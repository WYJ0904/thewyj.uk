const endpoint='/api/account/restrictions';
const time=value=>new Date(value).toLocaleString('zh-CN',{hour12:false});

export async function loadRestrictions({root,api,apiGet,escapeHtml:e,valid}){
  root.textContent='正在读取限制记录…';
  try{
    const {cases}=await apiGet(endpoint);
    if(!valid())return;
    root.innerHTML=cases.map((c,i)=>{
      const active=c.state==='active'&&c.until_ms>Date.now();
      const label=active?'临时受限':c.state==='released'?'已解除':'已到期';
      return `<article><strong>${label} · ${e(c.reason)}</strong>
        <p>${time(c.starts)} — ${time(c.until_ms)}</p>
        ${c.appeal?'<p>申诉 · '+e(c.appeal)+'</p><p>'+(c.reply?'处理回复 · '+e(c.reply):'等待管理员复核')+'</p>':
        `<form data-case="${i}"><label>私人申诉<textarea name="message" maxlength="800" rows="3" required></textarea></label>
          <button type="submit">提交申诉</button><p role="status"></p></form>`}</article>`;
    }).join('')||'<p>暂无账户限制记录。</p>';
    for(const form of root.querySelectorAll('form'))form.addEventListener('submit',async event=>{
      event.preventDefault();
      const {id,revision}=cases[Number(form.dataset.case)];
      const status=form.querySelector('[role=status]'),button=form.querySelector('button');
      if(!valid()||button.disabled)return;
      button.disabled=true;
      status.textContent='正在提交…';
      try{
        await api(endpoint,{op:'appeal',id,revision,message:form.elements.message.value.trim()});
        if(valid())await loadRestrictions({root,api,apiGet,escapeHtml:e,valid});
      }catch(error){button.disabled=false;status.textContent=error.message}
    });
  }catch(error){if(valid())root.textContent=error.message}
}
