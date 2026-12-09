// Only public business contact information belongs in this module.
window.RuijingContact = (() => {
  "use strict";
  function publicUrl(raw, allowLocal) {
    if (typeof raw !== "string" || !raw.trim() || /[\\\u0000-\u001f]/.test(raw)) return "";
    const text = raw.trim();
    try {
      const u = new URL(text, document.baseURI);
      if (u.username || u.password) return "";
      if (u.protocol === "https:" || (u.protocol === "http:" && u.origin === location.origin)) return u.href;
      if (allowLocal && u.protocol === "file:" && !text.startsWith("/") &&
          !/^[a-z][a-z0-9+.-]*:/i.test(text) && !text.split("/").includes("..")) return u.href;
    } catch { /* Ignore malformed configuration values. */ }
    return "";
  }
  function clean(raw = {}) {
    const str = key => typeof raw[key] === "string" ? raw[key].trim() : "";
    const phone = str("phone");
    const digits = phone.replace(/[^0-9]/g, "");
    return {
      phone: /^\+?[\d\s()（）-]+$/.test(phone) && digits.length >= 6 && digits.length <= 18 ? phone : "",
      wechatId: /^[a-zA-Z0-9_-]{3,64}$/.test(str("wechatId")) ? str("wechatId") : "",
      wechatQr: publicUrl(str("wechatQr"), true),
      address: str("address").slice(0, 250),
      mapUrl: publicUrl(str("mapUrl"), false)
    };
  }
  let settings = clean(window.RuijingConfig?.contact);
  let owner = null;
  const dialog = document.createElement("dialog");
  dialog.id = "contact-dialog";
  dialog.setAttribute("aria-labelledby", "contact-dialog-heading");
  dialog.innerHTML = '<div class="rc-panel"><header><h2 id="contact-dialog-heading"></h2><button type="button" aria-label="关闭联系窗口" class="rc-close">×</button></header><div class="rc-details"></div></div>';
  const content = dialog.querySelector(".rc-details");
  function element(tag, text, className) {
    const el = document.createElement(tag);
    if (text) el.textContent = text;
    if (className) el.className = className;
    return el;
  }
  function configured(channel) {
    if (channel === "phone") return Boolean(settings.phone);
    if (channel === "wechat") return Boolean(settings.wechatId || settings.wechatQr);
    return false;
  }
  function addCopy(value, label) {
    const copy = element("button", label, "rc-action");
    copy.type = "button";
    const message = element("p", "", "rc-msg");
    message.setAttribute("role", "status");
    copy.addEventListener("click", async () => {
      try { await navigator.clipboard.writeText(value); message.textContent = "已复制"; }
      catch {
        const input = element("input");
        input.setAttribute("aria-label", "可手动复制的联系信息");
        input.value = value;
        input.readOnly = true;
        message.replaceChildren(input);
        input.select();
        input.focus();
      }
    });
    content.append(copy, message);
  }
  function render(channel) {
    dialog.querySelector("h2").textContent = channel === "phone" ? "电话咨询" : "微信咨询";
    content.replaceChildren();
    if (channel === "phone" && settings.phone) {
      content.append(element("p", settings.phone, "rc-value"));
      const call = element("a", "拨打电话", "rc-action rc-primary");
      call.href = "tel:" + settings.phone.replace(/[^\d+]/g, "");
      content.append(call);
      addCopy(settings.phone, "复制号码");
    } else if (channel === "wechat" && configured(channel)) {
      if (settings.wechatQr) {
        const qr = element("img", "", "rc-qr");
        qr.alt = "瑞景苗木业务联系微信二维码";
        qr.addEventListener("error", () => {
          qr.replaceWith(element("p", settings.wechatId ? "二维码暂时无法载入，可复制微信号。" : "二维码暂时无法载入，可填写询价单。"));
        }, {once:true});
        qr.src = settings.wechatQr;
        content.append(qr);
      }
      if (settings.wechatId) {
        content.append(element("p", "微信号　" + settings.wechatId, "rc-value"));
        addCopy(settings.wechatId, "复制微信号");
      }
    } else {
      const note = channel === "phone" ? "业务电话尚未公布，可先填写询价单。" : "业务微信尚未公布，可先填写询价单。";
      content.append(element("p", note));
    }
    const inquire = element("button", "填写询价单", "rc-continue");
    inquire.type = "button";
    inquire.addEventListener("click", () => {
      dialog.close();
      document.dispatchEvent(new CustomEvent("ruijing:inquire"));
    });
    content.append(inquire);
  }
  function paintAddress() {
    document.querySelectorAll("[data-visit-address]").forEach(el => {
      el.textContent = settings.address;
      el.hidden = !settings.address;
    });
    document.querySelectorAll("a[data-visit-map]").forEach(el => {
      el.hidden = !settings.mapUrl;
      if (settings.mapUrl) { el.href = settings.mapUrl; el.rel = "noopener noreferrer"; }
      else el.removeAttribute("href");
    });
  }
  function init() {
    if (dialog.isConnected) return;
    document.body.append(dialog);
    dialog.querySelector(".rc-close").addEventListener("click", () => dialog.close());
    dialog.addEventListener("click", event => { if (event.target === dialog) dialog.close(); });
    dialog.addEventListener("close", () => { owner = null; });
    const rail = element("aside", "", "rc-rail");
    rail.setAttribute("aria-label", "快捷联系");
    rail.innerHTML = '<button type="button" data-contact="phone">电话咨询</button><button type="button" data-contact="wechat">微信咨询</button><button type="button" data-basket>询价清单<span data-basket-count></span></button><button type="button" data-inquire>询价</button>';
    document.body.append(rail);
    document.addEventListener("ruijing:visit-render", paintAddress);
    function renderCount(count) {
      for (const badge of document.querySelectorAll("[data-basket-count]")) badge.textContent = count ? " " + count : "";
    }
    renderCount(window.RuijingBasket?.list().length || 0);
    document.addEventListener("ruijing:basket-change", e => renderCount(e.detail.count));
    document.addEventListener("click", event => {
      const trigger = event.target.closest("[data-contact]");
      if (!trigger || !["phone","wechat"].includes(trigger.dataset.contact)) return;
      event.preventDefault();
      owner = trigger.dataset.contact;
      render(owner);
      if (!dialog.open) dialog.showModal();
    });
    paintAddress();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init, {once:true});
  else init();
  const ready = window.RuijingApi.contactSettings().then(raw => {
    settings = clean(raw);
    paintAddress();
    if (dialog.open && owner) render(owner);
  });
  return { ready, configured };
})();
