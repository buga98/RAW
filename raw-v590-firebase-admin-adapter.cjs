/* RAW V5.90 trusted Firebase Admin integration.
 * Required only on the VPS. Uses application-default service identity; NO
 * service-account JSON in this repository or distributed desktop clients.
 */
"use strict";
function createFirebaseLeaseProviders({admin,projectId,studioId}={}){
 if(!admin||!admin.apps||typeof admin.initializeApp!=="function"||
  typeof admin.auth!=="function"||typeof admin.firestore!=="function")
  throw Error("FIREBASE_ADMIN_REQUIRED");
 if(typeof projectId!=="string"||!/^[-a-z0-9]{6,80}$/.test(projectId)||
  typeof studioId!=="string"||!/^[A-Za-z0-9_-]{4,96}$/.test(studioId))
  throw Error("EXPECTED_PROJECT_AND_STUDIO_REQUIRED");
 if(!admin.apps.length)admin.initializeApp({credential:admin.credential.applicationDefault(),projectId});
 const auth=admin.auth(),db=admin.firestore();
 async function verifyIdToken(idToken){
  const c=await auth.verifyIdToken(idToken,true);
  // Never accept UID/email from renderer; these claims are signature-checked.
  if(c.aud!==projectId||c.email_verified!==true||c.rawAccessDisabled===true)
   throw Error("IDENTITY_REJECTED");
  return {uid:c.uid,email_verified:true,rawAccessDisabled:false};
 }
 async function readStudioLease(requestStudioId){
  if(requestStudioId!==studioId)throw Error("UNEXPECTED_STUDIO");
  const snap=await db.collection("rawStudioLeasesV533").doc(studioId).get();
  if(!snap.exists)return null;
  const s=snap.data();
  // V533's authoritative runId is the active RAW audio session ID.
  return {studioId,status:s.status,sessionId:s.runId,ownerUid:s.ownerUid,
   epoch:s.epoch,leaseId:s.leaseId};
 }
 return Object.freeze({verifyIdToken,readStudioLease});
}
module.exports={createFirebaseLeaseProviders};
