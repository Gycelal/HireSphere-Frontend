import { Outlet, useNavigate, useParams } from "react-router-dom"
import { useState, useEffect, createContext } from "react"
import { privateApi } from "../services/api"
import toast from "react-hot-toast";
import { deleteJobApplicationDraft, saveJobApplicationDraft, getJobApplicationDraft } from "../utils/jobApplicationDB";
import { useSelector } from "react-redux";

export const ApplicationContext = createContext();

const ApplicationLayout = () => {
    const { jobId } = useParams()
    const userId = useSelector(state => state.auth.user?.id)
    const navigate = useNavigate();

    const [isHydrated, setIsHydrated] = useState(false)

    const [job, setJob] = useState(null)
    const [loadingJob, setLoadingJob] = useState(true)

    const [localResume, setLocalResume] = useState(null)
    const [selectedResume, setSelectedResume] = useState(null)

    const [aiAnalysis, setAiAnalysis] = useState(null)

    const [coverLetter, setCoverLetter] = useState(null)

    const [assistantMessages, setAssistantMessages] = useState([])


    // fetches job and manages its related state
    useEffect(() => {
        if (!jobId || String(job?.id) === String(jobId)) return;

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

    useEffect(() => {
        if (!isHydrated) return;

        saveJobApplicationDraft({
            id: `${userId}:${jobId}`,
            localResume,
            selectedResume: selectedResume ? selectedResume.source === 'local'
                ? { source: 'local' }
                : selectedResume
                : null,
            aiAnalysis,
            coverLetter,
            assistantMessages,
        });
    }, [isHydrated, userId, jobId, localResume, selectedResume, aiAnalysis, coverLetter, assistantMessages])

    useEffect(() => {
        const restoreDraft = async () => {
            try {
                const draft = await getJobApplicationDraft(
                    `${userId}:${jobId}`
                );
                if (draft) {
                    setLocalResume(draft.localResume);
                    if (draft.selectedResume?.source === 'local') {
                        setSelectedResume({ ...draft.localResume, source: 'local' });
                    } else if (draft.selectedResume) {
                        setSelectedResume(draft.selectedResume);
                    }
                    setAiAnalysis(draft.aiAnalysis ?? null);
                    setCoverLetter(draft.coverLetter ?? null);
                    setAssistantMessages(
                        Array.isArray(draft.assistantMessages) ? draft.assistantMessages : []
                    );
                } else {
                    setAiAnalysis(null);
                    setCoverLetter(null);
                    setAssistantMessages([]);
                }

            } catch (error) {
                console.error("Failed to restore draft:", error)
            } finally {
                setIsHydrated(true);
            }
        };
        restoreDraft();
    }, [userId, jobId])

    const cancelApplication = async () => {
        await deleteJobApplicationDraft(`${userId}:${jobId}`);
        navigate(`/candidate/jobs/${jobId}`)
    }

    if (!isHydrated || loadingJob) {
        return (
            <div className="">
                loading....
            </div>
        )
    }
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
                setAiAnalysis,
                cancelApplication,
                coverLetter,
                setCoverLetter,
                assistantMessages,
                setAssistantMessages,
            }}
        >
            <Outlet />
        </ApplicationContext.Provider>
    )
}

export default ApplicationLayout