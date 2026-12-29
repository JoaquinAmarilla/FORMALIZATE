import { test } from "node:test";
import assert from "node:assert/strict";
import { readProfile, saveProfile } from "../src/features/profile/profileStore.ts";

function fixture() {
  const row = { id: "a", full_name: "Ana", headline: "", is_public: false, bio: "original" };
  const roles = new Set(["worker"]);
  const db = {
    owner: "a", failRole: false, calls: 0,
    auth: { getUser: async () => ({ data: { user: { id: db.owner } } }) },
    from(table) {
      db.calls++;
      let filter;
      let patch;
      return {
        select() { return this; },
        update(data) { patch = data; return this; },
        eq(key, id) { filter = [key,id]; return this; },
        async single() {
          assert.equal(table, "profiles");
          assert.deepEqual(filter, ["id","a"]);
          if (patch) {
            assert.deepEqual(Object.keys(patch).sort(), ["full_name","headline"]);
            Object.assign(row,patch);
          }
          return { data: row };
        },
        async order() {
          assert.equal(table,"profile_roles");
          assert.deepEqual(filter,["profile_id","a"]);
          return { data: [...roles].map(role => ({role})) };
        },
        async upsert(data,opts) {
          assert.equal(table,"profile_roles");
          assert.equal(data.profile_id,"a");
          assert.deepEqual(opts,{onConflict:"profile_id,role",ignoreDuplicates:true});
          if (db.failRole) return {error:true};
          roles.add(data.role);
          return {};
        }
      };
    }
  };
  return {db,row};
}
test("read back profile and keep earlier roles on retry", async () => {
  const {db,row} = fixture();
  for(let i=0;i<2;i++) await saveProfile(db,"a"," Ana "," Pintura ","contractor");
  assert.deepEqual(await readProfile(db,"a"),{fullName:"Ana",headline:"Pintura",isPublic:false,roles:["worker","contractor"]});
  assert.equal(row.bio,"original");
});
test("reject another account before touching a table", async () => {
  const {db}=fixture();
  db.owner="b";
  await assert.rejects(readProfile(db,"a"),/session/);
  await assert.rejects(saveProfile(db,"a","Ana","","worker"),/session/);
  assert.equal(db.calls,0);
});
test("blank name or unexpected role cannot be saved", async () => {
  const {db}=fixture();
  await assert.rejects(saveProfile(db,"a"," ","","worker"),/invalid/);
  await assert.rejects(saveProfile(db,"a","Ana","","admin"),/invalid/);
  assert.equal(db.calls,0);
});
test("a partial write is reported and can be retried", async () => {
  const {db}=fixture();
  db.failRole=true;
  await assert.rejects(saveProfile(db,"a","Ana","","hirer"),/role/);
  db.failRole=false;
  assert.deepEqual((await saveProfile(db,"a","Ana","","hirer")).roles,["worker","hirer"]);
});
test("session change during a save blocks confirmation", async () => {
  const {db}=fixture();
  let n=0;
  db.auth.getUser=async()=>({data:{user:{id:++n===1?"a":"b"}}});
  await assert.rejects(saveProfile(db,"a","Ana","","hirer"),/session/);
});
