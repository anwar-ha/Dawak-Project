/* Only the remote connection loads the Firebase SDK; the parser always uses phone assets. */
window.DawakFirebase = (() => {
    const config = {
        projectId: 'YOUR_FIREBASE_PROJECT_ID',
        apiKey: 'YOUR_FIREBASE_WEB_API_KEY',
        authDomain: 'YOUR_FIREBASE_AUTH_DOMAIN',
        databaseURL: 'YOUR_FIREBASE_DATABASE_URL'
    };
    const writerUid = 'YOUR_AUTHORIZED_WRITER_UID';
    const origin = 'https://www.gstatic.com/firebasejs/12.7.0/';
    const base = 'devices/dispenser1/';
    let loading;
    async function load() {
        const [appModule, authModule, database] = await Promise.all([
            import(origin + 'firebase-app.js'), import(origin + 'firebase-auth.js'), import(origin + 'firebase-database.js')
        ]);
        const app = appModule.initializeApp(config, 'dawak-dispenser1');
        const auth = authModule.initializeAuth(app, { persistence: authModule.inMemoryPersistence });
        const db = database.getDatabase(app);
        return { authModule, database, auth, db };
    }
    async function connect(email, password, onUpdate, onError) {
        if (!loading) loading = load().catch(error => { loading = null; throw error; });
        const { authModule, database, auth, db } = await loading;
        const credential = await authModule.signInWithEmailAndPassword(auth, email, password);
        if (credential.user.uid !== writerUid) {
            await authModule.signOut(auth);
            throw Error('Sign in with the Firebase account authorized to write dispenser1 schedules.');
        }
        const schedule = database.ref(db, base + 'schedule'), status = database.ref(db, base + 'status');
        const stops = [];
        let closed = false;
        function listen(key, ref) {
            stops.push(database.onValue(ref, snap => { if (!closed) onUpdate(key, snap.val()); },
                error => { if (!closed) onError(key, error); }));
        }
        listen('connected', database.ref(db, '.info/connected'));
        listen('offset', database.ref(db, '.info/serverTimeOffset'));
        listen('schedule', schedule);
        listen('status', status);
        return {
            async readSchedule() { return (await database.get(schedule)).val(); },
            async publish(review) {
                const result = await database.runTransaction(schedule, current => {
                    if (!DawakSchedule.same(current, review.before)) return;
                    return review.after;
                }, { applyLocally: false });
                if (!result.committed) {
                    const error = Error('The Firebase schedule changed. Review the latest version before sending.');
                    error.code = 'dawak/conflict';
                    throw error;
                }
                if (!DawakSchedule.same(result.snapshot.val(), review.after))
                    throw Error('Firebase returned a different schedule. Check the current version.');
            },
            async close() {
                closed = true;
                stops.splice(0).forEach(stop => stop());
                await authModule.signOut(auth);
            }
        };
    }
    // Separate Firebase app/auth instance: monitoring cannot replace the writer session.
    let familyLoading;
    async function connectFamily(email, password, onUpdate, onError) {
        if (!familyLoading) familyLoading = (async () => {
            const [appModule, authModule, database] = await Promise.all([
                import(origin + 'firebase-app.js'), import(origin + 'firebase-auth.js'), import(origin + 'firebase-database.js')
            ]);
            const app = appModule.initializeApp(config, 'dawak-family-readonly');
            const auth = authModule.initializeAuth(app, { persistence: authModule.inMemoryPersistence });
            return {authModule, database, auth, db: database.getDatabase(app)};
        })().catch(error => { familyLoading = null; throw error; });
        const {authModule,database,auth,db} = await familyLoading;
        const credential = await authModule.signInWithEmailAndPassword(auth,email,password);
        if (credential.user.uid === writerUid) { await authModule.signOut(auth); throw Error('Use a separate authorized family account, not the dispenser writer.'); }
        let closed = false;
        const stops = [];
        try {
            // Database rules, not this UI, must authorize the read.
            const schedule = database.ref(db,base+'schedule');
            stops.push(database.onValue(database.ref(db,'.info/connected'),snap=>{if(!closed)onUpdate('connected',snap.val());},err=>{if(!closed)onError(err);}));
            stops.push(database.onValue(schedule,snap=>{if(!closed)onUpdate('schedule',snap.val());},err=>{if(!closed)onError(err);}));
        } catch(error) { stops.forEach(stop=>stop()); await authModule.signOut(auth); throw error; }
        return {async close(){closed=true;stops.splice(0).forEach(stop=>stop());await authModule.signOut(auth);}};
    }
    return { connect, connectFamily };
})();
