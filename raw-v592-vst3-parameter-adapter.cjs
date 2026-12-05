/* Hardware integration boundary: intentionally NO speculative VST3 parameter IDs.
 * Must be replaced by verified native VST3 host adapter with real vendor readback.
 * Never claim success on GUI state, sent MIDI or optimistic local renderer changes.
 */
"use strict";
async function apply(){
 throw Error("VST3_PARAMETER_API_NOT_CONNECTED");
}
module.exports={apply};
