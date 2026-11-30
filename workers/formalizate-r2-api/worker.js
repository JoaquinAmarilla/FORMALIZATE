export default {
  async fetch(request, env) {
    const cors = {"Access-Control-Allow-Origin":"*","Access-Control-Allow-Methods":"GET, POST, DELETE, OPTIONS","Access-Control-Allow-Headers":"Authorization, Content-Type, apikey","Access-Control-Max-Age":"86400"};
    const json = (data,status=200,headers={}) => new Response(JSON.stringify(data),{status,headers:{...cors,"Content-Type":"application/json",...headers}});
    if(request.method==="OPTIONS") return new Response(null,{status:204,headers:cors});
    const url=new URL(request.url), auth=request.headers.get("Authorization")||"", token=auth.startsWith("Bearer ")?auth.slice(7):"";
    let user=null;
    if(token){const a=await fetch(env.SUPABASE_URL+"/auth/v1/user",{headers:{apikey:env.SUPABASE_ANON_KEY,Authorization:"Bearer "+token}});if(a.ok) user=await a.json();}
    const h=(extra={})=>({apikey:env.SUPABASE_ANON_KEY,...(token?{Authorization:"Bearer "+token}:{}),"Content-Type":"application/json",...extra});
    if(request.method==="POST"&&url.pathname==="/upload"){
      if(!user?.id)return json({error:"Authentication required"},401);
      const f=await request.formData(),file=f.get("file"),eid=f.get("experience_id"),caption=String(f.get("caption")||"").slice(0,500),visibility=f.get("visibility")==="public"?"public":"private";
      if(!(file instanceof File)||!eid)return json({error:"file and experience_id are required"},400);
      const types={"image/jpeg":"jpg","image/png":"png","image/webp":"webp"},ext=types[file.type];
      if(!ext)return json({error:"Only JPG, PNG and WebP images are allowed"},415);
      if(file.size<1||file.size>5242880)return json({error:"Maximum file size is 5 MB"},413);
      const er=await fetch(env.SUPABASE_URL+"/rest/v1/experiences?id=eq."+encodeURIComponent(eid)+"&profile_id=eq."+encodeURIComponent(user.id)+"&select=id",{headers:h()});
      if(!er.ok)return json({error:"Could not validate experience ownership"},502);
      if(!(await er.json()).length)return json({error:"Experience not found or not owned by this user"},403);
      const key=user.id+"/"+eid+"/"+crypto.randomUUID()+"."+ext;
      await env.FORMALIZAR.put(key,file.stream(),{httpMetadata:{contentType:file.type},customMetadata:{owner:user.id,experience_id:eid}});
      const mr=await fetch(env.SUPABASE_URL+"/rest/v1/experience_media",{method:"POST",headers:h({Prefer:"return=representation"}),body:JSON.stringify({experience_id:eid,storage_path:key,caption:caption||null,visibility})});
      if(!mr.ok){await env.FORMALIZAR.delete(key);return json({error:mr.status===400||mr.status===409?"This experience already has 10 photos or the upload is invalid":"Could not save media metadata"},mr.status===400||mr.status===409?409:502);}
      return json({media:(await mr.json())[0]||null},201);
    }
    const m=url.pathname.match(/^\/media\/([0-9a-fA-F-]{36})$/);
    if(m&&request.method==="GET"){
      const r=await fetch(env.SUPABASE_URL+"/rest/v1/experience_media?id=eq."+encodeURIComponent(m[1])+"&select=id,storage_path,visibility",{headers:h()});
      if(!r.ok)return json({error:"Could not retrieve media metadata"},502);
      const rows=await r.json();if(!rows.length)return json({error:"Media not found or access denied"},404);
      const obj=await env.FORMALIZAR.get(rows[0].storage_path);if(!obj)return json({error:"Stored object not found"},404);
      const headers=new Headers(cors);obj.writeHttpMetadata(headers);headers.set("Cache-Control",rows[0].visibility==="public"?"public, max-age=300":"private, no-store");headers.set("X-Content-Type-Options","nosniff");
      return new Response(obj.body,{headers});
    }
    if(m&&request.method==="DELETE"){
      if(!user?.id)return json({error:"Authentication required"},401);
      const r=await fetch(env.SUPABASE_URL+"/rest/v1/experience_media?id=eq."+encodeURIComponent(m[1])+"&select=id,storage_path",{headers:h()});
      if(!r.ok)return json({error:"Could not retrieve media metadata"},502);
      const rows=await r.json();if(!rows.length)return json({error:"Media not found or access denied"},404);
      const d=await fetch(env.SUPABASE_URL+"/rest/v1/experience_media?id=eq."+encodeURIComponent(m[1]),{method:"DELETE",headers:h({Prefer:"return=minimal"})});
      if(!d.ok)return json({error:"Could not delete media metadata"},502);
      await env.FORMALIZAR.delete(rows[0].storage_path);return json({deleted:true});
    }
    return json({error:"Not found"},404);
  }
};
