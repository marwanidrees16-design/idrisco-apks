// --- Part 2 ---
(function() {
  const BATCH_SIZE = 35;
  let visibleLimit = BATCH_SIZE;

  // 1. التحميل الكسول للصور بدون المساس بالتصميم
  function applyLazyImgs(root) {
    const scope = root || document;
    scope.querySelectorAll("img").forEach(function(img) {
      if (!img.hasAttribute("loading")) img.setAttribute("loading", "lazy");
      if (!img.hasAttribute("decoding")) img.setAttribute("decoding", "async");
    });
  }

  // 2. تأخير البحث قليلا (Debounce) لمنع إعادة الرسم مع كل حرف
  function debounceSearchInputs() {
    document.querySelectorAll('input[type="search"], input[placeholder*="بحث"], input[id*="search"], input[class*="search"]').forEach(function(inp) {
      if (inp.dataset.mandoubDebounced) return;
      inp.dataset.mandoubDebounced = "1";
      let timer = null;
      inp.addEventListener("input", function(e) {
        if (e.isTrusted) {
          clearTimeout(timer);
          timer = setTimeout(function() {
            inp.dispatchEvent(new Event("change", { bubbles: true }));
          }, 220);
        }
      }, true);
    });
  }

  // 3. عرض المنتجات على دفعات (35 منتجا) مع زر "عرض المزيد" عند وجود قوائم طويلة
  function paginateLongLists() {
    const containers = document.querySelectorAll("[id*='product'], [class*='product-list'], [class*='products-grid'], tbody");
    containers.forEach(function(box) {
      const children = Array.from(box.children).filter(function(el) {
        return !el.classList.contains("mandoub-load-more-wrap");
      });
      if (children.length > visibleLimit) {
        children.forEach(function(el, idx) {
          el.style.display = idx < visibleLimit ? "" : "none";
        });
        let btnWrap = box.querySelector(".mandoub-load-more-wrap");
        if (!btnWrap) {
          btnWrap = document.createElement("div");
          btnWrap.className = "mandoub-load-more-wrap";
          btnWrap.style.cssText = "grid-column:1/-1;text-align:center;padding:12px;";
          const btn = document.createElement("button");
          btn.type = "button";
          btn.textContent = "عرض المزيد من المنتجات (" + (children.length - visibleLimit) + " متبقية)";
          btn.style.cssText = "padding:8px 16px;border-radius:10px;border:1px solid #d4af37;background:#1e293b;color:#f8fafc;cursor:pointer;font-weight:bold;";
          btn.onclick = function() {
            visibleLimit += BATCH_SIZE;
            paginateLongLists();
            applyLazyImgs(box);
          };
          btnWrap.appendChild(btn);
          box.appendChild(btnWrap);
        } else {
          const btn = btnWrap.querySelector("button");
          const rem = children.length - visibleLimit;
          if (rem > 0) {
            btn.textContent = "عرض المزيد من المنتجات (" + rem + " متبقية)";
            btnWrap.style.display = "";
          } else {
            btnWrap.style.display = "none";
          }
        }
      } else {
        children.forEach(function(el) { el.style.display = ""; });
        const btnWrap = box.querySelector(".mandoub-load-more-wrap");
        if (btnWrap) btnWrap.style.display = "none";
      }
    });
  }

  // 4. منع تجميد الشاشة أثناء استدعاء render المتكرر
  if (typeof window.render === "function") {
    const origRender = window.render;
    let rafId = null;
    window.render = function(...args) {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(function() {
        rafId = null;
        origRender.apply(this, args);
        applyLazyImgs(document);
        debounceSearchInputs();
        paginateLongLists();
      });
    };
  }

  window.addEventListener("DOMContentLoaded", function() {
    applyLazyImgs(document);
    debounceSearchInputs();
    paginateLongLists();
  });
})();

