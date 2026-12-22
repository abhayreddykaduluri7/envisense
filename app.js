import {initializeApp} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import {getAuth,signInWithEmailAndPassword,signOut,onAuthStateChanged} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import {getDatabase,ref,onValue} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-database.js";
const config={apiKey: "AIzaSyBRMBJJkdTd_XwI4InKliK8-F3rwPLCDEU",authDomain:"iotd-e4676.firebaseapp.com",databaseURL:"https://iotd-e4676-default-rtdb.firebaseio.com",projectId:"iotd-e4676",storageBucket:"iotd-e4676.firebasestorage.app",messagingSenderId:"1049772201171",appId:"1:1049772201171:web:5f07914720a1a49bab0b26"};
const app=initializeApp(config),auth=getAuth(app),db=getDatabase(app),$=id=>document.getElementById(id);
const hist={mq2:[],mq7:[],temperature:[],humidity:[]};let stop=null;
$("loginForm").addEventListener("submit",async e=>{e.preventDefault();$("error").textContent="";try{await signInWithEmailAndPassword(auth,$("email").value.trim(),$("password").value)}catch(err){$("error").textContent="Sign-in failed: "+err.code}});
$("logout").onclick=()=>signOut(auth);
const localMode = location.hostname === "192.168.4.1";
if (localMode) {
  $("login").classList.add("hidden");
  $("dashboard").classList.remove("hidden");
  $("logout").classList.add("hidden");
  $("connection").textContent = "LOCAL ESP32";
  $("connection").className = "pill online";
  async function pollLocal() {
    try {
      const response = await fetch("/api/status", {cache:"no-store"});
      if (!response.ok) throw new Error("HTTP " + response.status);
      const data = await response.json();
      render(data, true);
    } catch (err) {
      $("deviceState").textContent = "LOCAL CONNECTION ERROR";
      $("updatedAt").textContent = err.message;
    }
  }
  pollLocal();
  setInterval(pollLocal, 1000);
} else {
  onAuthStateChanged(auth,user=>{
    $("login").classList.toggle("hidden",!!user);
    $("dashboard").classList.toggle("hidden",!user);
    $("logout").classList.toggle("hidden",!user);
    if(stop){stop();stop=null}
    if(user) listen();
  });
}
function listen(){
  stop=onValue(ref(db,"devices/ENVISENSE/current"),snap=>{
    if(!snap.exists()){$("deviceState").textContent="NO DATA";return}
    render(snap.val(), false);
  },err=>{
    $("deviceState").textContent="DATABASE ERROR";
    $("updatedAt").textContent=err.message;
  });
}
function render(d, isLocal=false){for(const k of ["mq2","mq7"])$(k).textContent=d[k]??"—";$("temperature").textContent=d.temperature??"—";$("humidity").textContent=d.humidity??"—";$("mq2State").textContent=d.mq2Warning?"Above threshold":"Raw ADC reading";$("mq7State").textContent=d.mq7Warning?"Above threshold":"Raw ADC reading";let age=Date.now()-Number(d.updatedAt||0),online=isLocal||(age>=0&&age<60000);$("deviceState").textContent=online?"DEVICE ONLINE":"DEVICE OFFLINE";$("updatedAt").textContent=d.updatedAt?new Date(d.updatedAt).toLocaleString():"No timestamp";$("connection").textContent=online?"DEVICE ONLINE":"DEVICE OFFLINE";$("connection").className="pill "+(online?"online":"offline");let warn=!!(d.mq2Warning||d.mq7Warning);$("alert").className="alert"+(warn?" warning":"");$("alert").textContent=warn?"Warning: a sensor reading crossed its configured threshold.":"Monitoring active. No configured threshold crossed.";for(let k of Object.keys(hist)){if(d[k]!=null){hist[k].push(Number(d[k]));if(hist[k].length>60)hist[k].shift()}}drawAll()}
function chart(id,vals,color){let c=$(id),x=c.getContext("2d"),w=c.clientWidth,h=180,r=devicePixelRatio||1;c.width=w*r;c.height=h*r;x.setTransform(r,0,0,r,0,0);x.clearRect(0,0,w,h);x.strokeStyle="#273750";for(let i=0;i<5;i++){let y=10+i*35;x.beginPath();x.moveTo(30,y);x.lineTo(w-5,y);x.stroke()}if(!vals.length){x.fillStyle="#91a2bc";x.fillText("Waiting for readings",40,90);return}let lo=Math.min(...vals),hi=Math.max(...vals);if(lo===hi){lo--;hi++}x.strokeStyle=color;x.lineWidth=2.5;x.beginPath();vals.forEach((v,i)=>{let px=30+i/Math.max(1,vals.length-1)*(w-38),py=10+(hi-v)/(hi-lo)*140;i?x.lineTo(px,py):x.moveTo(px,py)});x.stroke()}
function drawAll(){chart("c1",hist.mq2,"#35d5e8");chart("c2",hist.mq7,"#a995ff");chart("c3",hist.temperature,"#40d9a0");chart("c4",hist.humidity,"#35d5e8")}
window.addEventListener("resize",drawAll);
