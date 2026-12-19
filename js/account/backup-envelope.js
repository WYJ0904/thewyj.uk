
import { ui } from "./security-copy.js?release=20261219-aeris-task62-fluid-navigation";

const BACKUP_FORMAT='aeris-encrypted-backup';
const BACKUP_CONTAINER_VER=1;
const BACKUP_SCHEMA_VER='aeris.backup.v1';
const BACKUP_MAX_BYTES=16*1024*1024;
const backupEnc=new TextEncoder();
const backupDec=new TextDecoder('utf-8',{fatal:true});

function backupCanonicalJson(value) {
  if(value===null||typeof value!=='object')return JSON.stringify(value);
  if(Array.isArray(value))return `[${value.map(backupCanonicalJson).join(',')}]`;
  const pairs=[];
  for(const k of Object.keys(value).sort()) {
    if(value[k]===undefined)continue;
    pairs.push(`${JSON.stringify(k)}:${backupCanonicalJson(value[k])}`);
  }
  return `{${pairs.join(',')}}`;
}
async function backupSha256Hex(input) {
  const bytes=typeof input==='string'?backupEnc.encode(input):new Uint8Array(input);
  const digest=await crypto.subtle.digest('SHA-256',bytes);
  return Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');
}
function backupBytesToB64(bytes) {
  const view=bytes instanceof Uint8Array?bytes:new Uint8Array(bytes);
  let bin='';
  for(let i=0;i<view.length;i+=0x8000)bin+=String.fromCharCode(...view.subarray(i,i+0x8000));
  return btoa(bin);
}
function backupB64ToBytes(b64) {
  const bin=atob(String(b64||'').trim());
  const bytes=new Uint8Array(bin.length);
  for(let i=0;i<bin.length;i+=1)bytes[i]=bin.charCodeAt(i);
  return bytes;
}
function backupAad(h) {
  return backupEnc.encode(backupCanonicalJson({
    format:String(h.format||''),
    container_version:Number(h.container_version||0),
    schema_version:String(h.schema_version||''),
    account_id_sha256:String(h.account_id_sha256||''),
    export_id:String(h.export_id||''),
    created_at:String(h.created_at||''),
    manifest_sha256:String(h.manifest_sha256||''),
  }));
}
async function deriveClientBackupKey(passphrase,salt,iterations,usages) {
  if(iterations<=100000) {
    const base=await crypto.subtle.importKey('raw',backupEnc.encode(passphrase),'PBKDF2',false,['deriveKey']);
    return crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt,iterations},base,{name:'AES-GCM',length:256},false,usages);
  }
  let rem=iterations,cur=backupEnc.encode(passphrase);
  while(rem>0) {
    const chunk=Math.min(100000,rem);
    const key=await crypto.subtle.importKey('raw',cur,'PBKDF2',false,['deriveBits']);
    cur=new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt,iterations:chunk},key,256));
    rem-=chunk;
  }
  return crypto.subtle.importKey('raw',cur,{name:'AES-GCM',length:256},false,usages);
}
async function clientEncryptEnvelope(envelope,passphrase) {
  if(typeof passphrase!=='string'||passphrase.length<10||passphrase.length>256)throw new Error(ui('security.length'));
  const salt=crypto.getRandomValues(new Uint8Array(16));
  const iv=crypto.getRandomValues(new Uint8Array(12));
  const iterations=100000;
  const key=await deriveClientBackupKey(passphrase,salt,iterations,['encrypt']);
  const header={
    format:BACKUP_FORMAT,
    container_version:BACKUP_CONTAINER_VER,
    schema_version:String(envelope.schema_version||BACKUP_SCHEMA_VER),
    account_id_sha256:String(envelope.account_binding?.account_id_sha256||''),
    export_id:String(envelope.export_id||''),
    created_at:String(envelope.created_at||''),
    manifest_sha256:String(envelope.manifest_sha256||''),
  };
  const plain=backupEnc.encode(JSON.stringify(envelope));
  if(plain.byteLength>BACKUP_MAX_BYTES)throw new Error(ui('security.limit'));
  const cipherBuf=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:backupAad(header),tagLength:128},key,plain);
  return {
    format:BACKUP_FORMAT,
    container_version:BACKUP_CONTAINER_VER,
    schema_version:header.schema_version,
    export_id:header.export_id,
    created_at:header.created_at,
    account_binding:{account_id_sha256:header.account_id_sha256,binding_version:1},
    manifest_sha256:header.manifest_sha256,
    privacy_declaration:envelope.privacy_declaration||{},
    crypto:{
      cipher:'AES-256-GCM',
      kdf:'PBKDF2-HMAC-SHA256',
      iterations,
      salt_b64:backupBytesToB64(salt),
      iv_b64:backupBytesToB64(iv),
      tag_bits:128,
      aad_fields:['format','container_version','schema_version','account_id_sha256','export_id','created_at','manifest_sha256'],
    },
    ciphertext_b64:backupBytesToB64(new Uint8Array(cipherBuf)),
  };
}
async function clientDecryptContainer(container,passphrase) {
  if(!container||container.format!==BACKUP_FORMAT)throw new Error(ui('security.invalid'));
  if(container.container_version!==BACKUP_CONTAINER_VER)throw new Error(ui('security.version',{version:container.container_version}));
  if(typeof passphrase!=='string'||passphrase.length<10)throw new Error(ui('security.passphrase'));
  const cm=container.crypto||{};
  if(cm.cipher!=='AES-256-GCM'||cm.kdf!=='PBKDF2-HMAC-SHA256')throw new Error(ui('security.metadata'));
  const iterations=Number(cm.iterations);
  if(!Number.isSafeInteger(iterations)||iterations<100000||iterations>600000)throw new Error(ui('security.kdf'));
  const salt=backupB64ToBytes(cm.salt_b64),iv=backupB64ToBytes(cm.iv_b64),cipher=backupB64ToBytes(container.ciphertext_b64);
  if(salt.byteLength!==16||iv.byteLength!==12||cipher.byteLength<16)throw new Error(ui('security.header'));
  const aad=backupAad({
    format:container.format,
    container_version:container.container_version,
    schema_version:container.schema_version,
    account_id_sha256:container.account_binding?.account_id_sha256,
    export_id:container.export_id,
    created_at:container.created_at,
    manifest_sha256:container.manifest_sha256,
  });
  const key=await deriveClientBackupKey(passphrase,salt,iterations,['decrypt']);
  let buf;
  try{buf=await crypto.subtle.decrypt({name:'AES-GCM',iv,additionalData:aad,tagLength:128},key,cipher);}
  catch(_){throw new Error(ui('security.decrypt'));}
  let env;
  try{env=JSON.parse(backupDec.decode(new Uint8Array(buf)));}
  catch(_){throw new Error(ui('security.format'));}
  const recomputedManifest=await backupSha256Hex(backupCanonicalJson(env.manifest));
  if(recomputedManifest!==container.manifest_sha256)throw new Error(ui('security.digest'));
  return env;
}
function triggerBrowserDownload(filename,content,mime) {
  const blob=new Blob([content],{type:mime});
  const url=URL.createObjectURL(blob);
  const a=document.createElement('a');
  a.href=url;a.download=filename;a.rel='noopener';
  document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),4000);
}

export {
  BACKUP_FORMAT, BACKUP_MAX_BYTES, clientEncryptEnvelope, clientDecryptContainer,
  triggerBrowserDownload,
};
