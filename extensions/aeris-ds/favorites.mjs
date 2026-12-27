// The key is scoped to this browser profile. It is not a password or an
// account credential and cannot be exported through Web Crypto.
function openStore() {
  return new Promise((resolve,reject)=>{
    const request=indexedDB.open("aeris-panel",1);
    request.onupgradeneeded=()=>request.result.createObjectStore("local");
    request.onsuccess=()=>resolve(request.result);
    request.onerror=()=>reject(request.error);
  });
}

function record(db,value) {
  return new Promise((resolve,reject)=>{
    const tx=db.transaction("local",value ? "readwrite" : "readonly");
    const store=tx.objectStore("local");
    const request=value ? store.put(value,"favorites") : store.get("favorites");
    tx.oncomplete=()=>resolve(request.result);
    tx.onabort=()=>reject(tx.error);
  });
}

async function decode({key,iv,box}) {
  const bytes=await crypto.subtle.decrypt({name:"AES-GCM",iv},key,box);
  return new TextDecoder().decode(bytes);
}

// Serialize edits across panels. Keep the legacy entry until the encrypted
// replacement has committed and can be read back with the stored key.
export function updateFavorites(edit) {
  return navigator.locks.request("aeris-favorites",async()=>{
    const db=await openStore();
    try {
      const previous=await record(db);
      const legacy=localStorage.getItem("favorites");
      const list=JSON.parse(previous ? await decode(previous) : legacy ?? "[]");
      if (!Array.isArray(list) || list.some(value=>typeof value!=="string")) throw Error("Invalid favorites");
      if (edit) edit(list);
      if (edit || legacy!==null) {
        const key=previous?.key ?? await crypto.subtle.generateKey({name:"AES-GCM",length:256},false,["encrypt","decrypt"]);
        const iv=crypto.getRandomValues(new Uint8Array(12));
        const text=JSON.stringify(list);
        const box=await crypto.subtle.encrypt({name:"AES-GCM",iv},key,new TextEncoder().encode(text));
        await record(db,{key,iv,box});
        if (legacy!==null && await decode(await record(db))===text && localStorage.getItem("favorites")===legacy) {
          localStorage.removeItem("favorites");
        }
      }
      return list;
    } finally { db.close(); }
  });
}
