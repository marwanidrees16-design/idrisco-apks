(function(){
  const DB = "https://mysupergame-bf2f1-default-rtdb.firebaseio.com/idrisco_sync";
  const CACHE = "idrisco_sync_cache_v1";
  const origSet = localStorage.setItem.bind(localStorage);

  function cleanText(val) {
    try {
      const s = typeof val === "string" ? val : JSON.stringify(val);
      return s.replace(/data:image\/[^"']+/g, "").slice(0, 4000);
    } catch(e) { return ""; }
  }

  function sendNode(subPath, payload) {
    try {
      fetch(DB + "/" + subPath + ".json", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      }).catch(()=>{});
    } catch(e) {}
  }

  async function pullFromCloud() {
    try {
      const r = await fetch(DB + ".json");
      if (!r.ok) return;
      const d = await r.json();
      if (d && typeof d === "object") {
        origSet(CACHE, JSON.stringify(d));
        if (d.products) origSet("idrisco_products", JSON.stringify(Object.values(d.products)));
        if (d.targets) origSet("idrisco_targets", JSON.stringify(Object.values(d.targets)));
        if (d.exceptions) origSet("idrisco_exceptions", JSON.stringify(Object.values(d.exceptions)));
        window.dispatchEvent(new CustomEvent("idrisco-sync-updated", { detail: d }));
      }
    } catch(e) {}
  }

  localStorage.setItem = function(k, v) {
    origSet(k, v);
    if (k === CACHE || k === "idrisco_products" || k === "idrisco_targets" || k === "idrisco_exceptions") return;
    const txt = cleanText(v);
    if (!txt) return;
    if (/product|item|price|stock/i.test(k)) {
      sendNode("products/" + Date.now(), { key: k, data: txt, ts: Date.now() });
    } else if (/target|goal/i.test(k)) {
      sendNode("targets/" + Date.now(), { key: k, data: txt, ts: Date.now() });
    } else if (/exception|rule|discount|limit/i.test(k)) {
      sendNode("exceptions/" + Date.now(), { key: k, data: txt, ts: Date.now() });
    } else if (/sale|invoice|order|cart|mandoub|bill|pos/i.test(k)) {
      sendNode("sales/" + Date.now(), { key: k, data: txt, ts: Date.now() });
    }
  };

  if (window.indexedDB && IDBObjectStore && IDBObjectStore.prototype) {
    const origPut = IDBObjectStore.prototype.put;
    const origAdd = IDBObjectStore.prototype.add;
    function hookWrite(origFn, args) {
      const res = origFn.apply(this, args);
      try {
        const storeName = String(this.name || "");
        const txt = cleanText(args[0]);
        if (txt) {
          if (/product|item|price/i.test(storeName)) sendNode("products/" + Date.now(), { store: storeName, data: txt, ts: Date.now() });
          else if (/target/i.test(storeName)) sendNode("targets/" + Date.now(), { store: storeName, data: txt, ts: Date.now() });
          else if (/exception|rule/i.test(storeName)) sendNode("exceptions/" + Date.now(), { store: storeName, data: txt, ts: Date.now() });
          else if (/sale|invoice|order|cart|mandoub/i.test(storeName)) sendNode("sales/" + Date.now(), { store: storeName, data: txt, ts: Date.now() });
        }
      } catch(e) {}
      return res;
    }
    IDBObjectStore.prototype.put = function() { return hookWrite(origPut, arguments); };
    IDBObjectStore.prototype.add = function() { return hookWrite(origAdd, arguments); };
  }

  window.IdriscoSync = {
    enabled: true,
    pullAll: pullFromCloud,
    pushTextItem: function(section, id, obj) {
      sendNode(section + "/" + (id || Date.now()), { data: cleanText(obj), ts: Date.now() });
    }
  };

  pullFromCloud();
  setInterval(pullFromCloud, 8000);
})();
