'use strict';
// Local demonstration backend for The Wellbeing Hub.
// Uses Node's built-in HTTP server and SQLite (node:sqlite; Node 22+).
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { DatabaseSync } = require('node:sqlite');

const ROOT = __dirname;
const PORT = Number(process.env.PORT || 3000);
const ADMIN_TOKEN = process.env.ADMIN_TOKEN || 'change-this-demo-token';
const DB_DIR = path.join(ROOT, 'data');
fs.mkdirSync(DB_DIR, { recursive: true });
const db = new DatabaseSync(path.join(DB_DIR, 'wellbeing.db'));
db.exec(`PRAGMA journal_mode = WAL;
CREATE TABLE IF NOT EXISTS bookings (
 id INTEGER PRIMARY KEY AUTOINCREMENT, event TEXT NOT NULL,
 first_name TEXT NOT NULL, last_name TEXT NOT NULL, email TEXT NOT NULL,
 attendees INTEGER NOT NULL CHECK(attendees BETWEEN 1 AND 4), notes TEXT DEFAULT '',
 created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS messages (
 id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, email TEXT NOT NULL,
 topic TEXT NOT NULL, message TEXT NOT NULL,
 created_at TEXT NOT NULL DEFAULT (datetime('now'))
);`);

const allowedEvents = new Set(['Neighbourhood morning walk','Mindful art and tea','Family games afternoon','Gentle movement for beginners']);
const allowedTopics = new Set(['Service information','Events and activities','Family support','Accessibility request','Something else']);
const mime = {'.webmanifest':'application/manifest+json; charset=utf-8','.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.txt':'text/plain; charset=utf-8','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml'};
const rate = new Map();
function send(res, status, data) { res.writeHead(status, {'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'same-origin','X-Frame-Options':'DENY','Permissions-Policy':'camera=(), microphone=(), geolocation=()'}); res.end(JSON.stringify(data)); }
function getBody(req) { return new Promise((resolve,reject)=>{let raw=''; req.on('data',c=>{raw+=c; if(raw.length>12000){reject(new Error('Request too large'));req.destroy();}}); req.on('end',()=>{try{resolve(JSON.parse(raw||'{}'));}catch{reject(new Error('Invalid JSON'));}}); req.on('error',reject);}); }
function str(v,max) { return typeof v==='string' ? v.trim().slice(0,max) : ''; }
function validEmail(v) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) && v.length<=254; }
function rateLimited(req) { const ip=req.socket.remoteAddress||'local'; const now=Date.now(); const entry=rate.get(ip)||{start:now,count:0}; if(now-entry.start>60000){entry.start=now;entry.count=0;} entry.count++; rate.set(ip,entry); return entry.count>20; }
function authorized(req) { const a=Buffer.from(String(req.headers['x-admin-token']||'')); const b=Buffer.from(ADMIN_TOKEN); return a.length===b.length && crypto.timingSafeEqual(a,b) && ADMIN_TOKEN!=='change-this-demo-token'; }
function serveFile(req,res) {
 let pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
 if(pathname==='/') pathname='/index.html';
 const target=path.resolve(ROOT,'.'+pathname);
 if(!target.startsWith(ROOT+path.sep)){res.writeHead(403);return res.end('Forbidden');}
 fs.readFile(target,(err,data)=>{if(err){res.writeHead(404,{'Content-Type':'text/plain'});return res.end('Not found');}
 res.writeHead(200,{'Content-Type':mime[path.extname(target)]||'application/octet-stream','X-Content-Type-Options':'nosniff','Referrer-Policy':'same-origin','X-Frame-Options':'DENY','Permissions-Policy':'camera=(), microphone=(), geolocation=()','Content-Security-Policy':"default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'"});res.end(data);});
}
const server=http.createServer(async(req,res)=>{
 const url=new URL(req.url,'http://localhost');
 if(req.method==='POST' && url.pathname.startsWith('/api/') && rateLimited(req)) return send(res,429,{error:'Too many requests. Please wait and try again.'});
 try {
  if(req.method==='GET' && url.pathname==='/api/health') return send(res,200,{status:'ok',service:'Wellbeing Hub API',database:'connected'});
  if(req.method==='POST' && url.pathname==='/api/bookings') {
   const b=await getBody(req); const event=str(b.event,100), first=str(b.firstName,60), last=str(b.lastName,60), email=str(b.email,254), notes=str(b.notes,800); const attendees=Number(b.attendees);
   if(!allowedEvents.has(event)||!first||!last||!validEmail(email)||!Number.isInteger(attendees)||attendees<1||attendees>4) return send(res,400,{error:'Please check all required booking details.'});
   const result=db.prepare('INSERT INTO bookings(event,first_name,last_name,email,attendees,notes) VALUES(?,?,?,?,?,?)').run(event,first,last,email,attendees,notes);
   return send(res,201,{message:'Your registration has been saved.',bookingId:Number(result.lastInsertRowid)});
  }
  if(req.method==='POST' && url.pathname==='/api/messages') {
   const b=await getBody(req); const name=str(b.name,100), email=str(b.email,254), topic=str(b.topic,80), message=str(b.message,1200);
   if(!name||!validEmail(email)||!allowedTopics.has(topic)||message.length<5) return send(res,400,{error:'Please check your name, email, topic and message.'});
   const result=db.prepare('INSERT INTO messages(name,email,topic,message) VALUES(?,?,?,?)').run(name,email,topic,message);
   return send(res,201,{message:'Your message has been saved. Thank you for contacting the Hub.',messageId:Number(result.lastInsertRowid)});
  }
  if(req.method==='GET' && url.pathname==='/api/admin/bookings') {
   if(!authorized(req)) return send(res,401,{error:'Admin access denied. Set a private ADMIN_TOKEN before starting the server.'});
   const rows=db.prepare('SELECT id,event,first_name AS firstName,last_name AS lastName,email,attendees,notes,created_at AS createdAt FROM bookings ORDER BY id DESC LIMIT 200').all(); return send(res,200,{bookings:rows});
  }
  if(req.method==='GET' && url.pathname==='/api/admin/messages') {
   if(!authorized(req)) return send(res,401,{error:'Admin access denied. Set a private ADMIN_TOKEN before starting the server.'});
   const rows=db.prepare('SELECT id,name,email,topic,message,created_at AS createdAt FROM messages ORDER BY id DESC LIMIT 200').all(); return send(res,200,{messages:rows});
  }
  if(url.pathname.startsWith('/api/')) return send(res,404,{error:'Endpoint not found'});
  if(req.method!=='GET' && req.method!=='HEAD'){res.writeHead(405);return res.end('Method not allowed');}
  serveFile(req,res);
 } catch(err) { console.error(err.message); if(!res.headersSent) send(res,400,{error:err.message==='Request too large'?'Request too large.': 'Unable to process the request. Please try again.'}); }
});
server.listen(PORT, '0.0.0.0', () => {
  console.log(`Wellbeing Hub server running on port ${PORT}`);
  console.log(`SQLite database: ${path.join(DB_DIR, 'wellbeing.db')}`);

  if (ADMIN_TOKEN === 'change-this-demo-token') {
    console.warn('ADMIN WARNING: Set a private ADMIN_TOKEN environment variable to enable the admin dashboard.');
  }
});
process.on('SIGINT',()=>{db.close();server.close(()=>process.exit(0));});
