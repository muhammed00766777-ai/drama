const express=require('express'),{Pool}=require('pg'),c=require('crypto');
const E=process.env,SEC=E.SECRET||'degistir-beni',app=express();
const pool=new Pool({connectionString:E.DATABASE_URL,ssl:E.DATABASE_URL&&!/localhost/.test(E.DATABASE_URL)?{rejectUnauthorized:false}:false});
const q=(s,a)=>pool.query(s,a).then(r=>r.rows);
app.set('trust proxy',1);app.use(express.json({limit:'15mb'}));
const hm=b=>c.createHmac('sha256',SEC).update(b).digest('base64url');
const sign=o=>{const b=Buffer.from(JSON.stringify(o)).toString('base64url');return b+'.'+hm(b)};
const me=r=>{try{const [b,s]=/(?:^|; )s=([^;]+)/.exec(r.headers.cookie||'')[1].split('.');if(s.length==hm(b).length&&c.timingSafeEqual(Buffer.from(s),Buffer.from(hm(b)))){const o=JSON.parse(Buffer.from(b,'base64url'));if(o.exp>Date.now())return o}}catch(x){}return null};
const login=(r,res,u,admin)=>res.cookie('s',sign({u,admin,exp:Date.now()+7*864e5}),{httpOnly:true,sameSite:'lax',secure:r.secure,maxAge:7*864e5});
const hash=(p,s=c.randomBytes(8).toString('hex'))=>s+':'+c.scryptSync(p,s,32).toString('hex');
const inc=k=>q('insert into stats(k,n) values($1,1) on conflict(k) do update set n=stats.n+1',[k]);
const put=(k,v)=>q('insert into kv(k,v) values($1,$2) on conflict(k) do update set v=$2',[k,JSON.stringify(v)]);
const wrap=f=>(a,b)=>f(a,b).catch(e=>{console.error(e);b.status(500).json({error:'Sunucu hatası'})});
const adm=(r,res)=>{const m=me(r);if(m&&m.admin)return m;res.status(401).json({error:'Yetkisiz'})};
(async()=>{await q('create table if not exists kv(k text primary key,v jsonb)');await q('create table if not exists users(u text primary key,p text,ban boolean default false,d date default current_date)');await q('create table if not exists stats(k text primary key,n bigint default 0)')})().catch(e=>console.error('DB hatası',e));

app.get('/api/state',wrap(async(r,res)=>{const m=me(r),kv=Object.fromEntries((await q('select k,v from kv')).map(x=>[x.k,x.v])),st=Object.fromEntries((await q('select k,n from stats')).map(x=>[x.k,+x.n])),us=await q("select u,ban,to_char(d,'YYYY-MM-DD') d from users order by d");
 res.json({cfg:kv.cfg||{},series:(kv.series||[]).map(s=>({...s,views:st['w_'+s.id]||0})),
 vis:{total:st.v_total||0,uniq:st.v_uniq||0,days:Object.fromEntries(Object.entries(st).filter(([k])=>k.startsWith('d_')).map(([k,n])=>[k.slice(2),n]))},
 users:m&&m.admin?us:us.map(()=>0),me:m&&{u:m.u,admin:!!m.admin},cl:{c:E.CLOUDINARY_CLOUD,p:E.CLOUDINARY_PRESET}})}));
app.post('/api/visit',wrap(async(r,res)=>{await inc('v_total');await inc('d_'+new Date().toISOString().slice(0,10));if(r.body.n)await inc('v_uniq');res.json({})}));
app.post('/api/view',wrap(async(r,res)=>{const id=String(r.body.id);if(/^\d{1,16}$/.test(id))await inc('w_'+id);res.json({})}));
app.post('/api/login',wrap(async(r,res)=>{const {u='',p=''}=r.body;
 if(p&&u===E.ADMIN_USER&&p===E.ADMIN_PASS){login(r,res,u,true);return res.json({admin:true})}
 const [m]=await q('select * from users where u=$1',[u]);if(!m||hash(p,m.p.split(':')[0])!==m.p)return res.json({error:'Hatalı kullanıcı adı veya şifre'});
 if(m.ban)return res.json({error:'Hesabınız engellendi'});login(r,res,u,false);res.json({})}));
app.post('/api/register',wrap(async(r,res)=>{const {u='',p=''}=r.body;if(u.length<3||u.length>30||p.length<4||u===E.ADMIN_USER)return res.json({error:'Kullanıcı adı en az 3, şifre en az 4 karakter olmalı'});
 const x=await q('insert into users(u,p) values($1,$2) on conflict do nothing returning u',[u,hash(p)]);if(!x.length)return res.json({error:'Bu kullanıcı adı alınmış'});login(r,res,u,false);res.json({})}));
app.post('/api/logout',(r,res)=>{res.clearCookie('s');res.json({})});
app.post('/api/admin/save',wrap(async(r,res)=>{if(!adm(r,res))return;const {cfg,series,users}=r.body;
 if(cfg)await put('cfg',cfg);if(Array.isArray(series))await put('series',series.map(({views,...s})=>s));
 if(Array.isArray(users)){const ok=users.filter(x=>x&&x.u);await q('delete from users where u<>all($1::text[])',[ok.map(x=>x.u)]);for(const x of ok)await q('update users set ban=$2 where u=$1',[x.u,!!x.ban])}
 res.json({ok:1})}));
app.get('/health',(r,res)=>res.send('ok'));
app.use(express.static(__dirname+'/public'));
app.listen(E.PORT||3000,()=>console.log('DramaPall çalışıyor'));
