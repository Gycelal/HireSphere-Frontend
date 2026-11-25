import {openDB} from "idb";


const DB_NAME = 'hiresphere';
const STORE_NAME = 'applicationDraft';

const dbPromise = openDB(DB_NAME, 1, {
    upgrade(db){
        db.createObjectStore(STORE_NAME, {
            keyPath: 'id',
        });
    },
});


export const saveApplicationDraft = async (draft) => {
    const db = await dbPromise;
    await db.put(STORE_NAME, draft);
};


export const getApplicationDraft = async (id) => {
    const db = await dbPromise;
    return db.get(STORE_NAME, id)
};

export const deleteApplicationDraft = async (id) => {
    const db = await dbPromise;
    return db.delete(STORE_NAME, id)
}