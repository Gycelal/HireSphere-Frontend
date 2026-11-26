import { useNavigate } from "react-router-dom"
import { useNavigationguard } from "../context/NavigationGuardContext";




export const useGuardedNavigate = ()=>{
    const navigate = useNavigate();

    const {confirmNavigation} = useNavigationguard();

    const guardedNavigate = async (to, options) => {
        const destination = new URL(
            typeof to === 'string' ? to : to.pathname,
            window.location.origin
        );

        const canNavigate = await confirmNavigation(destination);

        if (canNavigate) {
            navigate(to, options);
        }
    };

    return guardedNavigate;
};