export const manualPushToCloud = async () => {
    try {
        await pushToCloud(true);
        console.log('Manual Push Success');
        return true;
    } catch(e) {
        console.error(e);
        return false;
    }
};

export const manualPullFromCloud = async () => {
    try {
        const email = localStorage.getItem('user_email');
        if (!email) return false;
        await pullFromCloud(true);
        console.log('Manual Pull Success');
        return true;
    } catch(e) {
        console.error(e);
        return false;
    }
};
