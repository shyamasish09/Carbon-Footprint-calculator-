const form = document.getElementById("calcForm");
const resultDiv = document.getElementById("result");
const ctx = document.getElementById("chart");
const weeklyCtx = document.getElementById("weeklyChart");
const progressBars = document.getElementById("progressBars");
const ecoTip = document.getElementById("ecoTip");
let chart, weeklyChart;

// ✅ Tips
const tips = [
  "Unplug chargers when not in use.",
  "Switch to LED bulbs.",
  "Limit TV time.",
  "Prefer video calls over travel.",
  "Switch off devices at night."
];

// ✅ Sync sliders/inputs
function sync(rangeId, inputId) {
  const r = document.getElementById(rangeId), i = document.getElementById(inputId);
  r.addEventListener("input", ()=> i.value=r.value);
  i.addEventListener("input", ()=> r.value=i.value);
}
sync("laptopRange","laptopInput");
sync("mobileRange","mobileInput");
sync("tvRange","tvInput");
sync("acRange","acInput");
sync("fridgeRange","fridgeInput");
sync("wmRange","wmInput");

// ✅ Calculate footprint
form.addEventListener("submit", e => {
  e.preventDefault();
  const laptop = +document.getElementById("laptopInput").value || 0;
  const mobile = +document.getElementById("mobileInput").value || 0;
  const tv = +document.getElementById("tvInput").value || 0;
  const ac = +document.getElementById("acInput").value || 0;
  const fridge = +document.getElementById("fridgeInput").value || 0;
  const wm = +document.getElementById("wmInput").value || 0;

  const f = { laptop:0.06, mobile:0.02, tv:0.1, ac:0.2, fridge:0.05, wm:0.15 };
  const lCO2 = laptop*f.laptop,
        mCO2 = mobile*f.mobile,
        tCO2 = tv*f.tv,
        acCO2 = ac*f.ac,
        fridgeCO2 = fridge*f.fridge,
        wmCO2 = wm*f.wm;

  const total = lCO2+mCO2+tCO2+acCO2+fridgeCO2+wmCO2;

  saveToHistory(total);
  localStorage.setItem("lastData", JSON.stringify({ laptop, mobile, tv, ac, fridge, wm }));

  resultDiv.classList.remove("d-none");
  resultDiv.innerHTML = `🌍 Your footprint: <b>${total.toFixed(2)} kg CO₂</b>`;
  
  if(chart) chart.destroy();
  chart = new Chart(ctx, { 
    type:"doughnut", 
    data:{ 
      labels:["Laptop","Mobile","TV","AC","Fridge","Washing Machine"],
      datasets:[{ 
        data:[lCO2,mCO2,tCO2,acCO2,fridgeCO2,wmCO2], 
        backgroundColor:["#42a5f5","#66bb6a","#ff7043","#1e88e5","#fdd835","#757575"] 
      }] 
    }
  });

  progressBars.classList.remove("d-none");
  setBar("laptopBar", lCO2, total);
  setBar("mobileBar", mCO2, total);
  setBar("tvBar", tCO2, total);
  setBar("acBar", acCO2, total);
  setBar("fridgeBar", fridgeCO2, total);
  setBar("wmBar", wmCO2, total);

  checkGoal(total); checkBadges(total);
  updateWeeklyChart();

  // ✅ Show scroll reminder
  scrollReminder.classList.remove("d-none", "hidden");
});

// ✅ Progress Bars
function setBar(id,val,total){ const b=document.getElementById(id); const p= total? (val/total*100).toFixed(1):0; b.style.width=p+"%"; b.innerText=p+"%"; }

// ✅ Goal
document.getElementById("saveGoal").addEventListener("click",()=>{
  const goal=+document.getElementById("goalInput").value; 
  localStorage.setItem("goal",goal); 
  document.getElementById("goalStatus").innerText="Goal saved: "+goal+" kg CO₂";
});
function checkGoal(total){
  const g=+localStorage.getItem("goal"); if(!g) return;
  const s=document.getElementById("goalStatus");
  s.innerText= total<=g ? "✅ Goal Achieved!" : "❌ Over Goal";
}

// ✅ Achievements
function checkBadges(total){
  const badges=document.getElementById("badges"); badges.innerHTML="";
  if(total<0.5) badges.innerHTML+="<li>🌱 Eco Hero</li>";
  if(total<1) badges.innerHTML+="<li>⚡ Saver</li>";
  if(total<2) badges.innerHTML+="<li>💡 Conscious User</li>";
}

// ✅ Eco Tip
ecoTip.innerText = tips[Math.floor(Math.random()*tips.length)];

// ✅ Dark/Light Mode
document.getElementById("modeToggle").addEventListener("click",()=>{
  document.body.classList.toggle("dark-mode"); 
  document.body.classList.toggle("light-mode");
});

// ✅ Weekly Tracker
function saveToHistory(val){
  let hist=JSON.parse(localStorage.getItem("history"))||[];
  const today=new Date().toLocaleDateString();
  hist=hist.filter(h=>h.date!==today);
  hist.push({date:today,value:val});
  if(hist.length>7) hist.shift();
  localStorage.setItem("history",JSON.stringify(hist));
}
function updateWeeklyChart(){
  const hist=JSON.parse(localStorage.getItem("history"))||[];
  if(weeklyChart) weeklyChart.destroy();
  weeklyChart=new Chart(weeklyCtx,{ type:"line", data:{ labels:hist.map(h=>h.date), datasets:[{ label:"Daily CO₂", data:hist.map(h=>h.value), borderColor:"#42a5f5" }] }});
}

// ✅ Export CSV
document.getElementById("downloadCSV").addEventListener("click",()=>{
  const hist=JSON.parse(localStorage.getItem("history"))||[];
  let csv="Date,CO₂\n"+hist.map(h=>`${h.date},${h.value}`).join("\n");
  const blob=new Blob([csv],{type:"text/csv"});
  const a=document.createElement("a"); a.href=URL.createObjectURL(blob); a.download="carbon_data.csv"; a.click();
});

// ✅ Export PDF
document.getElementById("downloadPDF").addEventListener("click",()=>{
  const { jsPDF } = window.jspdf;
  const pdf=new jsPDF(); pdf.text("Carbon Footprint Report",20,20);
  const hist=JSON.parse(localStorage.getItem("history"))||[];
  hist.forEach((h,i)=> pdf.text(`${h.date}: ${h.value} kg CO₂`,20,30+i*10));
  pdf.save("carbon_report.pdf");
});

// ✅ Share
document.getElementById("shareBtn").addEventListener("click",()=>{
  const val=resultDiv.innerText||"My carbon footprint today!";
  if(navigator.share) navigator.share({ title:"Carbon Footprint", text:val, url:window.location.href });
  else alert("Sharing not supported on this browser");
});

// ✅ Reminder
window.addEventListener("DOMContentLoaded",()=>{
  updateWeeklyChart();
  const last=localStorage.getItem("lastCalcDate");
  const today=new Date().toLocaleDateString();
  if(last!==today) alert("🔔 Don't forget to calculate your footprint today!");
  localStorage.setItem("lastCalcDate",today);
});

// ✅ Scroll Reminder functionality
const scrollReminder = document.getElementById("scrollReminder");
window.addEventListener("scroll", () => {
  if (!scrollReminder.classList.contains("d-none")) {
    scrollReminder.classList.add("hidden");
    setTimeout(() => scrollReminder.classList.add("d-none"), 300);
  }
});