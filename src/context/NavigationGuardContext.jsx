import { createContext, useCallback, useContext } from "react";


const NavigationGuardContext = createContext(null);

export const NavigationGuardProvider = ({children}) => {
    const guardRef = useRef(null);

    const registerGuard = useCallback((guard)=>{
        guardRef.current = guard;

        return ()=>{
            if (guardRef.current === guard) {
                guardRef.current === null;
            }
        }
    }, []);

    const confirmNavigation = useCallback(async (destination) => {
        const guard = guardRef.current;

        if(!guard || guard.shouldBlock(destination)) {
            return true;
        }

        const confirmed = window.confirm(guard.message);

        if (!confirmed){
            return false;
        }

        await guard.onConfirm();

        return true;
    }, []);

    const value = {
        registerGuard,
        confirmNavigation,
    };

    return (
        <NavigationGuardContext.Provider value={value}>
            {children}
        </NavigationGuardContext.Provider>
    );
};


export const useNavigationguard = ()=> {
    const context = useContext(NavigationGuardContext);

    if(!context) {
        throw new Error("useNavigationGuard must be used inside NavigationGuardProvider");
    }

    return context;
};