export async function persistMediaRecord(storage,key,blob){await storage.write(key,blob);try{return await storage.save();}catch(error){try{await storage.remove(key);}catch{}throw error;}}
