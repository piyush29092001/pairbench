import { WebContainer } from '@webcontainer/api';

// WebContainer can only be booted once per page, so share the promise.
let booting = null;

export const getWebContainer = () => {
    if (!booting) {
        booting = WebContainer.boot().catch(err => {
            booting = null;
            throw err;
        });
    }
    return booting;
};
