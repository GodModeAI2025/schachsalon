// Schachsalon, 2026-12-20. SPDX-License-Identifier: GPL-3.0-only
// This local adapter runs only inside the dedicated Stockfish worker.
// Supply the unmodified WASM release from memory, including on an opaque file: origin.
function loadEngine(payload){
  self.fetch=async()=>{
    const raw=atob(payload);
    const bytes=new Uint8Array(raw.length);
    for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
    return new Response(bytes,{headers:{'Content-Type':'application/wasm'}});
  };
}
