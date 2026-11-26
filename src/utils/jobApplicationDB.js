import {openDB} from "idb";


const DB_NAME = 'hiresphere';
const STORE_NAME = 'jobApplicationDraft';

const dbPromise = openDB(DB_NAME, 1, {
    upgrade(db){
        db.createObjectStore(STORE_NAME, {
            keyPath: 'id',
        });
    },
});


export const saveJobApplicationDraft = async (draft) => {
    const db = await dbPromise;
    await db.put(STORE_NAME, draft);
};


export const getJobApplicationDraft = async (id) => {
    const db = await dbPromise;
    return db.get(STORE_NAME, id)
};

export const deleteJobApplicationDraft = async (id) => {
    const db = await dbPromise;
    return db.delete(STORE_NAME, id)
}