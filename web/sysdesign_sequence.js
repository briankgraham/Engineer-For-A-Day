// Draws a timeline of who does what, in order, for lesson pages (lesson block {seq:{...}}).
// API: sdSequence({title, actors:[name], steps:[[from, to, label, tone?]]}) -> HTMLElement
// from/to are actor indexes. to === null makes the step a note on that actor. tone is "bad" or "ok". Time runs downward.
window.sdSequence=(()=>{
const W=720,TOP=46,ROW=46;
const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const css=document.createElement("style");
css.textContent=`
.sdq{margin:14px 0 20px;border:1px solid var(--line);border-radius:var(--radius);background:var(--surface);padding:12px 12px 6px;overflow-x:auto}
.sdq figcaption{font-size:13px;font-weight:600;margin:0 4px 8px}
.sdq svg{display:block;width:100%;min-width:560px;height:auto;font-size:12.5px;line-height:1}
.sdq .box{fill:var(--head);stroke:var(--line)}.sdq .life{stroke:var(--line);stroke-dasharray:4 4}
.sdq text{fill:var(--text,currentColor);text-anchor:middle}.sdq .who{font-weight:700}
.sdq .m{--c:var(--muted)}.sdq .m.bad{--c:#e0524d}.sdq .m.ok{--c:#2fa564}
.sdq .m line,.sdq .m path{stroke:var(--c);stroke-width:1.6;fill:none}
.sdq .m.bad text,.sdq .m.ok text{fill:var(--c);font-weight:600}
.sdq .note{fill:var(--surface);stroke:var(--c)}`;
document.head.appendChild(css);
const ctx=document.createElement("canvas").getContext("2d");
return ({title,actors,steps})=>{
  const col=W/actors.length,x=i=>col*(i+.5),H=TOP+steps.length*ROW+8;
  ctx.font="600 12.5px sans-serif";
  let s=actors.map((a,i)=>`<line class="life" x1="${x(i)}" y1="30" x2="${x(i)}" y2="${H}"/><rect class="box" x="${x(i)-70}" y="4" width="140" height="26" rx="7"/><text class="who" x="${x(i)}" y="21">${esc(a)}</text>`).join("");
  steps.forEach(([from,to,label,tone],k)=>{
    const y=TOP+k*ROW;
    if(to===null){
      const w=Math.min(W-8,ctx.measureText(label).width+26),left=Math.max(4,Math.min(W-w-4,x(from)-w/2));
      s+=`<g class="m ${tone||""}"><rect class="note" x="${left}" y="${y+5}" width="${w}" height="26" rx="6"/><text x="${left+w/2}" y="${y+22}">${esc(label)}</text></g>`;
    }else{
      const a=x(from),b=x(to),d=b>a?-1:1;
      s+=`<g class="m ${tone||""}"><text x="${(a+b)/2}" y="${y+17}">${esc(label)}</text><line x1="${a}" y1="${y+27}" x2="${b}" y2="${y+27}"/><path d="M${b+d*8},${y+22}L${b},${y+27}L${b+d*8},${y+32}"/></g>`;
    }
  });
  const fig=document.createElement("figure");fig.className="sdq";
  if(title){const c=document.createElement("figcaption");c.textContent=title;fig.appendChild(c)}
  const text=steps.map(([f,t,l])=>t===null?`${actors[f]}: ${l}`:`${actors[f]} to ${actors[t]}: ${l}`).join(". ");
  fig.insertAdjacentHTML("beforeend",`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc((title?title+". ":"")+text)}">${s}</svg>`);
  return fig;
};
})();
