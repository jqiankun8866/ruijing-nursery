window.RuijingBasket = (() => {
  const key = "ruijing-basket-v1:" + location.pathname.replace(/[^/]*$/, "");
  let rows = [];
  function restore() {
    try {
      const stored = JSON.parse(sessionStorage.getItem(key) || "[]");
      if (!Array.isArray(stored)) return;
      rows = stored.filter(r => r && typeof r.id === "string" && typeof r.name === "string" && typeof r.reference === "string" &&
        ["specific", "similar"].includes(r.kind) && Number.isInteger(r.quantity) && r.quantity >= 1 && r.quantity <= 999999);
    } catch { /* Storage can be unavailable in a private or local-file session. */ }
  }
  restore();
  function save() {
    try { sessionStorage.setItem(key, JSON.stringify(rows)); } catch { /* Still usable on this page. */ }
    document.dispatchEvent(new CustomEvent("ruijing:basket-change", {detail:{count:rows.length}}));
  }
  function add(plant) {
    if (!plant?.id) return;
    const id = String(plant.id);
    const already = rows.some(r => r.id === id);
    if (!already) {
      const fields = window.RuijingPlantFields;
      rows.push({id, name:String(plant.name || plant.species || id), reference:fields.number(plant),
        specs:fields.dimensions(plant).filter(([,v]) => v).map(([k,v]) => k+" "+v).join("　"),
        kind:"specific", quantity:1});
      save();
    }
    let notice = document.querySelector(".rq-added");
    if (!notice) {
      notice = document.createElement("div");
      notice.className = "rq-added";
      notice.setAttribute("role", "status");
    }
    const host = [...document.querySelectorAll("dialog[open]")].pop() || document.body;
    host.append(notice);
    const review = document.createElement("button");
    review.type = "button";
    review.dataset.basket = "";
    review.textContent = "查看清单";
    notice.replaceChildren(document.createTextNode(already ? "该树已在清单中　" : "已加入询价清单　"),review);
    clearTimeout(add.timer);
    add.timer = setTimeout(() => notice.remove(), 4200);
  }
  function remove(id) { rows = rows.filter(r => r.id !== id); save(); }
  function edit(id, kind, quantity) {
    const row = rows.find(r=>r.id === id);
    if (!row || !["specific","similar"].includes(kind) || !Number.isInteger(quantity) || quantity < 1 || quantity > 999999) return;
    row.kind = kind;
    row.quantity = kind === "specific" ? 1 : quantity;
    save();
  }
  function clearSubmitted(lines) {
    const sent = new Map(lines.map(i => [i.plantId, i]));
    rows = rows.filter(r => {
      const s = sent.get(r.id);
      return !s || s.kind !== r.kind || s.quantity !== r.quantity;
    });
    save();
  }
  document.addEventListener("ruijing:add", e => add(e.detail?.plant));
  window.addEventListener("pageshow", e => {
    if (e.persisted) {
      restore();
      document.dispatchEvent(new CustomEvent("ruijing:basket-change",{detail:{count:rows.length}}));
    }
  });
  return { list:() => rows.map(r=>({...r})), add, remove, edit, clearSubmitted };
})();

window.RuijingInquiry = (() => {
  function init() {
    const dialog = document.getElementById("inquiry-dialog");
    if (!dialog || dialog.dataset.ready) return;
    dialog.dataset.ready = "true";
    dialog.setAttribute("aria-labelledby", "inquiry-title");
    const { isPreview, submitInquiry } = window.RuijingApi;
    const preview = isPreview();

    // All markup here is static. Project, plant and service data are inserted as text.
    dialog.innerHTML = `
      <div class="rq-shell">
        <header class="rq-heading">
          <h2 id="inquiry-title">按清单询价</h2>
          <button type="button" class="rq-close" aria-label="关闭询价窗口">×</button>
        </header>
        <form class="rq-form">
          <fieldset class="rq-fields">
            <section class="rq-basket" hidden>
              <h3>已选苗木</h3><div class="rq-basket-rows"></div>
              <a href="./index.html#catalog" class="rq-browse">继续选苗</a>
            </section>
            <div class="rq-selected" hidden>
              <div><span>参考苗木规格</span><strong class="rq-tree-name"></strong><small class="rq-tree-spec"></small></div>
              <button type="button" class="rq-remove">移除</button>
            </div>
            <div class="rq-row">
              <label>项目名称<input name="projectName" required maxlength="100" autocomplete="off" placeholder="例如：园区道路补植"></label>
              <label>项目类型<select name="projectType">
                <option value="">请选择（选填）</option>
                <option>市政道路</option><option>企业园区</option><option>住宅小区</option><option>其他项目</option>
              </select></label>
            </div>
            <div class="rq-row">
              <label>联系人<input name="contactName" required maxlength="60" autocomplete="name"></label>
              <label>联系电话<input name="phone" type="tel" required maxlength="32" autocomplete="tel"></label>
            </div>
            <div class="rq-row rq-delivery">
              <label>到货地点（选填）<input name="deliveryLocation" maxlength="160" placeholder="城市、区县或项目现场"></label>
              <label>计划用苗日期（选填）<input name="neededOn" type="date"></label>
            </div>
            <div class="rq-visit-info" hidden><span data-visit-address hidden></span> <a data-visit-map hidden target="_blank" rel="noopener noreferrer">查看到访路线</a></div>
            <div class="rq-row rq-visit" hidden>
              <label>意向到访日期<input name="visitOn" type="date" disabled></label>
              <label>到访人数<input name="visitors" type="number" min="1" max="999" step="1" value="1" disabled></label>
            </div>
            <label class="rq-qty" hidden>同规格需求数量（株）<input name="quantity" type="number" min="1" max="999999" step="1" inputmode="numeric"></label>
            <label><span class="rq-request-label">采购需求</span>
              <textarea name="requirements" rows="3" required maxlength="3000" placeholder="可粘贴苗木清单，或填写品种、规格、数量和到货地点。"></textarea>
            </label>
          </fieldset>
          <div class="rq-actions">
            <p class="rq-note"></p>
            <button type="submit" class="rq-primary"></button>
          </div>
          <p class="rq-feedback" role="status" aria-live="polite"></p>
          <textarea class="rq-manual" aria-label="可手动复制的完整询价清单" rows="5" readonly hidden></textarea>
        </form>
        <section class="rq-receipt" hidden>
          <h3 tabindex="-1">询价已提交</h3>
          <p class="rq-receipt-id"></p>
          <button type="button" class="rq-primary rq-done">完成</button>
        </section>
      </div>`;

    const form = dialog.querySelector("form");
    const fields = form.elements;
    const selected = dialog.querySelector(".rq-selected");
    const quantityLabel = dialog.querySelector(".rq-qty");
    const feedback = dialog.querySelector(".rq-feedback");
    const manual = dialog.querySelector(".rq-manual");
    const submit = dialog.querySelector("button[type=submit]");
    const receipt = dialog.querySelector(".rq-receipt");
    let submitLabel = preview ? "复制询价清单" : "提交询价";
    const note = dialog.querySelector(".rq-note");
    note.textContent = preview ? "预览版可复制清单，交给销售核价。" : "提交后可获得本次询价编号。";
    submit.textContent = submitLabel;
    let plant = null;
    let retry = null;
    let pending = false;
    let unreadReceipt = false;
    let mode = "inquiry";
    const basketSection = dialog.querySelector(".rq-basket");
    const basketRows = dialog.querySelector(".rq-basket-rows");
    function basketForm() {
      const entries = window.RuijingBasket.list();
      basketRows.replaceChildren();
      if (!entries.length) {
        const message = document.createElement("p");
        message.textContent = "清单暂时为空，可从苗木详情加入需要的树，也可直接填写采购需求。";
        basketRows.append(message);
      }
      for (const row of entries) {
        const item = document.createElement("article");
        item.className = "rq-line";
        item.innerHTML = '<div class="rq-line-head"><strong></strong><button type="button" class="rq-remove">移除</button></div><small></small><div class="rq-row"><label>采购方式<select><option value="specific">指定这一株</option><option value="similar">采购同规格苗</option></select></label><label>数量（株）<input type="number" min="1" max="999999" step="1" required></label></div>';
        item.querySelector("strong").textContent = row.name + "　" + row.reference;
        item.querySelector("small").textContent = row.specs;
        const kind = item.querySelector("select"), qty = item.querySelector("input");
        kind.value = row.kind;
        qty.value = row.quantity;
        qty.readOnly = kind.value === "specific";
        function persist() {
          window.RuijingBasket.edit(row.id, kind.value, Number(qty.value));
        }
        kind.addEventListener("change", () => {
          qty.readOnly = kind.value === "specific";
          if (qty.readOnly || !qty.validity.valid) qty.value = "1";
          persist();
        });
        qty.addEventListener("input", persist);
        item.querySelector("button").addEventListener("click", () => {
          window.RuijingBasket.remove(row.id); basketForm(); syncMode();
        });
        basketRows.append(item);
      }
    }
    function syncMode() {
      const visiting = mode === "visit", multi = mode === "basket";
      dialog.querySelector("#inquiry-title").textContent = visiting ? "预约到基地看苗" : multi ? "我的询价清单" : "按清单询价";
      submitLabel = preview ? (visiting ? "复制预约需求" : "复制询价清单") : (visiting ? "提交预约申请" : "提交询价");
      note.textContent = visiting
        ? (preview ? "预览版可复制到访意向，交给销售确认时间。" : "提交后由工作人员确认到访时间。")
        : (preview ? "预览版可复制清单，交给销售核价。" : "提交后可获得本次询价编号。");
      submit.textContent = submitLabel;
      basketSection.hidden = !multi;
      dialog.querySelector(".rq-delivery").hidden = visiting;
      fields.deliveryLocation.disabled = fields.neededOn.disabled = visiting;
      dialog.querySelector(".rq-visit").hidden = !visiting;
      dialog.querySelector(".rq-visit-info").hidden = !visiting;
      if (visiting) document.dispatchEvent(new CustomEvent("ruijing:visit-render"));
      fields.visitOn.disabled = fields.visitors.disabled = !visiting;
      fields.visitOn.required = fields.visitors.required = visiting;
      const now = new Date();
      fields.visitOn.min = new Date(now.getTime() - now.getTimezoneOffset()*60000).toISOString().slice(0,10);
      const hasItems = multi && window.RuijingBasket.list().length > 0;
      fields.requirements.required = !(plant || hasItems || visiting);
      if (!fields.requirements.required) fields.requirements.setCustomValidity("");
      dialog.querySelector(".rq-request-label").textContent = visiting ? "意向树种、树号或到访时段（选填）" :
        (fields.requirements.required ? "采购需求" : "其他需求（选填）");
    }

    function updateSelection(nextPlant) {
      const previousQuantity = plant && plant.id === nextPlant?.id ? fields.quantity.value : "1";
      plant = nextPlant || null;
      selected.hidden = !plant;
      quantityLabel.hidden = !plant;
      fields.quantity.required = Boolean(plant);
      fields.quantity.disabled = !plant;
      fields.requirements.required = !plant;
      dialog.querySelector(".rq-request-label").textContent = plant ? "其他需求（选填）" : "采购需求";
      if (plant) {
        dialog.querySelector(".rq-tree-name").textContent = plant.name;
        const dimensions = window.RuijingPlantFields.dimensions(plant)
          .filter(([, value]) => value).map(([label, value]) => label + " " + value);
        dialog.querySelector(".rq-tree-spec").textContent = ["编号 " + window.RuijingPlantFields.number(plant), ...dimensions].join("　");
      }
      fields.quantity.value = plant ? previousQuantity : "";
    }

    function clearFeedback() {
      feedback.textContent = "";
      feedback.classList.remove("rq-error");
      manual.hidden = true;
      manual.value = "";
    }

    function open(detail = {}) {
      // Closing the dialog while waiting never cancels an already sent request.
      if (unreadReceipt) {
        unreadReceipt = false;
        if (!dialog.open) dialog.showModal();
        receipt.querySelector("h3").focus();
        return;
      }
      if (!pending) {
        if (!receipt.hidden) {
          form.reset();
          updateSelection(null);
          form.hidden = false;
          receipt.hidden = true;
          retry = null;
        }
        updateSelection(detail.plant?.id ? detail.plant : null);
        mode = detail.visit ? "visit" : detail.basket ? "basket" : "inquiry";
        if (mode === "basket") basketForm();
        else basketRows.replaceChildren();
        syncMode();
        if (detail.projectType && Array.from(fields.projectType.options).some(o => o.value === detail.projectType)) {
          fields.projectType.value = detail.projectType;
        }
        clearFeedback();
      }
      if (!dialog.open) dialog.showModal();
    }

    dialog.querySelector(".rq-close").addEventListener("click", () => dialog.close());
    dialog.querySelector(".rq-browse").addEventListener("click", () => dialog.close());
    dialog.querySelector(".rq-done").addEventListener("click", () => dialog.close());
    dialog.addEventListener("click", event => {
      if (event.target === dialog) dialog.close();
    });
    dialog.querySelector(".rq-selected .rq-remove").addEventListener("click", () => {
      updateSelection(null);
      clearFeedback();
      fields.requirements.focus();
    });
    document.addEventListener("click", event => {
      const trigger = event.target.closest("[data-inquire],[data-basket],[data-visit]");
      if (!trigger) return;
      event.preventDefault();
      open({ projectType: trigger.dataset.projectType, basket: trigger.hasAttribute("data-basket"), visit: trigger.hasAttribute("data-visit") });
    });
    document.addEventListener("ruijing:inquire", event => open(event.detail || {}));
    form.addEventListener("input", event => {
      if (event.target.setCustomValidity) event.target.setCustomValidity("");
      clearFeedback();
    });

    function payloadFromForm() {
      const value = key => fields.namedItem(key).value.trim();
      const payload = {
        projectName: value("projectName"),
        contactName: value("contactName"),
        phone: value("phone"),
        projectType: value("projectType"),
        plantId: plant ? String(plant.id) : null,
        quantity: plant ? Number(value("quantity")) : null,
        requirements: value("requirements")
      };
      if (mode === "basket") {
        const lines = window.RuijingBasket.list().map(r => ({plantId:r.id,kind:r.kind,quantity:r.quantity}));
        if (lines.length) payload.items = lines;
      }
      if (mode === "visit") {
        payload.requestType = "visit";
        payload.visitOn = value("visitOn");
        payload.visitors = Number(value("visitors"));
      } else {
        if (value("deliveryLocation")) payload.deliveryLocation = value("deliveryLocation");
        if (value("neededOn")) payload.neededOn = value("neededOn");
      }
      return payload;
    }

    function copiedList(payload) {
      const lines = [
        mode === "visit" ? "瑞景苗木看苗预约需求" : "瑞景苗木询价清单", "项目：" + payload.projectName,
        "联系人：" + payload.contactName, "联系电话：" + payload.phone
      ];
      if (payload.projectType) lines.push("项目类型：" + payload.projectType);
      if (payload.items) for (const row of window.RuijingBasket.list()) {
        lines.push(row.name + "　" + row.reference + "　" + (row.kind === "specific" ? "指定单株" : "同规格苗") + "　" + row.quantity + " 株",row.specs);
      }
      if (payload.visitOn) lines.push("意向到访：" + payload.visitOn + "，" + payload.visitors + " 人");
      if (payload.deliveryLocation) lines.push("到货地点：" + payload.deliveryLocation);
      if (payload.neededOn) lines.push("计划用苗：" + payload.neededOn);
      if (plant) lines.push("苗木：" + plant.name, dialog.querySelector(".rq-tree-spec").textContent,
        "同规格需求数量：" + payload.quantity + " 株");
      if (payload.requirements) lines.push("采购需求：" + payload.requirements);
      return lines.join("\n");
    }

    async function copyDraft(payload) {
      const text = copiedList(payload);
      try {
        await navigator.clipboard.writeText(text);
        feedback.textContent = payload.requestType === "visit" ? "预约意向已复制，可粘贴给销售确认看苗时间。" : "清单已复制，可粘贴给销售。预览版未发送询价。";
      } catch {
        manual.hidden = false;
        manual.value = text;
        manual.focus();
        manual.select();
        feedback.textContent = "请复制下方已选中的清单，再发给销售。";
      }
    }

    form.addEventListener("submit", async event => {
      event.preventDefault();
      if (pending) return;
      clearFeedback();
      const payload = payloadFromForm();
      for (const key of ["projectName", "contactName", "requirements"]) {
        if (fields[key].required && !payload[key]) {
          fields[key].setCustomValidity("请填写此项。");
          fields[key].reportValidity();
          return;
        }
      }
      if (!/^[+\d()（）\s－\-]{6,32}$/u.test(payload.phone) || payload.phone.replace(/\D/g, "").length < 6) {
        fields.phone.setCustomValidity("请输入方便联系的手机或固定电话号码。");
        fields.phone.reportValidity();
        return;
      }
      pending = true;
      submit.disabled = true;
      dialog.querySelector(".rq-fields").disabled = true;
      submit.textContent = preview ? "正在复制…" : "正在提交…";
      try {
        if (preview) {
          await copyDraft(payload);
          return;
        }
        const signature = JSON.stringify(payload);
        if (!retry || retry.signature !== signature) {
          const bytes = crypto.getRandomValues(new Uint8Array(16));
          retry = { signature, key: Array.from(bytes, b => b.toString(16).padStart(2, "0")).join("") };
        }
        const result = await submitInquiry(payload, retry.key);
        if (payload.items) window.RuijingBasket.clearSubmitted(payload.items);
        receipt.querySelector("h3").textContent = mode === "visit" ? "预约申请已提交" : "询价已提交";
        dialog.querySelector(".rq-receipt-id").textContent = (mode === "visit" ? "预约申请编号　" : "询价编号　") + result.inquiryId;
        form.hidden = true;
        receipt.hidden = false;
        unreadReceipt = !dialog.open;
        if (dialog.open) receipt.querySelector("h3").focus();
      } catch (error) {
        feedback.classList.add("rq-error");
        feedback.textContent = error.message || "暂时未能确认提交结果，请重试。";
      } finally {
        pending = false;
        dialog.querySelector(".rq-fields").disabled = false;
        submit.disabled = false;
        submit.textContent = submitLabel;
      }
    });
    updateSelection(null);
  }

  return { init };
})();
