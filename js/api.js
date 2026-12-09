// 页面只依赖这个适配层。若现有服务使用不同字段名，在此完成映射。
window.RuijingApi = (() => {
  const config = window.RuijingConfig;
  let previewRequest;

  function isPreview() {
    return config.mode === "preview";
  }

  function endpoint(key) {
    if (config.mode !== "api" || !config[key]) {
      throw new Error("线上接口尚未配置，请稍后再试。");
    }
    const target = new URL(config[key], document.baseURI);
    if (!["http:", "https:"].includes(target.protocol)) {
      throw new Error("接口地址配置有误。");
    }
    return target;
  }

  async function request(key, options = {}) {
    const url = endpoint(key);
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);
    try {
      const response = await fetch(url, {
        ...options,
        headers: { Accept: "application/json", ...options.headers },
        credentials: "omit",
        cache: "no-store",
        signal: controller.signal
      });
      if (response.status === 429) throw new Error("请求较频繁，请稍后再试。");
      if (!response.ok) throw new Error("服务暂时未能处理请求，请稍后重试。");
      return await response.json();
    } catch (error) {
      if (error.name === "AbortError") throw new Error("连接超时，请稍后重试。");
      if (error instanceof TypeError) throw new Error("连接失败，请检查网络后重试。");
      if (error instanceof SyntaxError) throw new Error("服务返回格式有误，请稍后重试。");
      throw error;
    } finally {
      clearTimeout(timeout);
    }
  }

  // Use a classic script so a developer can also preview the catalogue via file://.
  function loadPreviewCatalog() {
    if (Array.isArray(window.RuijingCatalog)) return Promise.resolve(window.RuijingCatalog);
    if (!previewRequest) {
      previewRequest = new Promise((resolve, reject) => {
        const script = document.createElement("script");
        script.src = "./js/catalog-data.js";
        function fail() {
          previewRequest = undefined;
          script.remove();
          reject(new Error("本地图册载入失败，请确认 js/catalog-data.js 存在后重试。"));
        }
        script.onload = () => Array.isArray(window.RuijingCatalog) ? resolve(window.RuijingCatalog) : fail();
        script.onerror = fail;
        document.head.append(script);
      });
    }
    return previewRequest;
  }

  async function listPlants() {
    const items = isPreview() ? await loadPreviewCatalog() : (await request("catalogEndpoint"))?.items;
    if (!Array.isArray(items)) throw new Error("暂时无法读取苗木目录。");
    return items;
  }

  async function submitInquiry(payload, idempotencyKey) {
    if (isPreview()) throw new Error("当前为本地预览，可复制询价清单。");
    if (!idempotencyKey) throw new Error("缺少询价请求标识。");
    const visiting = payload.requestType === "visit" && Boolean(config.visitEndpoint);
    const result = await request(visiting ? "visitEndpoint" : "inquiryEndpoint", {
      method: "POST",
      headers: { "Content-Type": "application/json", "Idempotency-Key": idempotencyKey },
      body: JSON.stringify(payload)
    });
    const reference = visiting ? result?.visitId ?? result?.inquiryId : result?.inquiryId;
    if (!["string", "number"].includes(typeof reference) || !String(reference).trim()) {
      throw new Error("未收到询价编号，请保留当前清单并重试。");
    }
    return { inquiryId: String(reference) };
  }

  async function contactSettings() {
    if (!isPreview() && config.contactEndpoint) {
      try {
        const data = await request("contactEndpoint");
        if (data?.contact && typeof data.contact === "object" && !Array.isArray(data.contact)) {
          return { ...config.contact, ...data.contact };
        }
      } catch { /* Public local settings remain available while the service is offline. */ }
    }
    return config.contact || {};
  }

  return { isPreview, listPlants, submitInquiry, contactSettings };
})();
