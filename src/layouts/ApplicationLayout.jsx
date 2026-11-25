import { Outlet, useNavigate, useParams } from "react-router-dom"
import { useState, useEffect, createContext, useRef } from "react"
import { privateApi } from "../services/api"
import toast from "react-hot-toast";


export const ApplicationContext = createContext();

const ApplicationLayout = () => {
    const { jobId } = useParams()
    const navigate = useNavigate();

    const [job, setJob] = useState(null)
    const [loadingJob, setLoadingJob] = useState(true)

    const [localResume, setLocalResume] = useState(null)
    const [selectedResume, setSelectedResume] = useState(null)

    const [aiAnalysis, setAiAnalysis] = useState(null)

    // fetches job and manages its related state
    useEffect(() => {
        if (!jobId) return;

        const controller = new AbortController();

        const fetchJob = async () => {
            setJob(null)
            setLoadingJob(true)
            console.log("APPLICATION LAYOUT JOB EFFECT");

            try {
                const res = await privateApi.get(`jobs/${jobId}/`, {
                    signal: controller.signal
                });
                setJob(res.data);

            } catch (err) {
                if (controller.signal.aborted) return;

                toast.error(
                    err.response?.data?.detail || "Failed to load job details."
                );

                navigate("/find-jobs");
            } finally {
                if (!controller.signal.aborted) {
                    setLoadingJob(false);
                }
            }
        };

        fetchJob();

        return () => {
            controller.abort();
        };

    }, [jobId, navigate]);


    const previousNavigate = useRef(navigate);

    useEffect(() => {
    console.log(
        "Navigate identity changed:",
        previousNavigate.current !== navigate
    );

    previousNavigate.current = navigate;
    }, [navigate]);
    return (
        <ApplicationContext.Provider
            value={{
                job,
                loadingJob,
                selectedResume,
                setSelectedResume,
                localResume,
                setLocalResume,
                aiAnalysis,
                setAiAnalysis
            }}
        >
            <Outlet />
        </ApplicationContext.Provider>
    )
}

export default ApplicationLayout