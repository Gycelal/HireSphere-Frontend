import { Outlet } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { useEffect, useRef } from 'react'
import { Toaster } from 'react-hot-toast'
import { fetchCurrentUser } from './store/slices/authSlice'
import toast from 'react-hot-toast'

function App () {
  const mode = useSelector(state => state.theme.mode)
  const { isAuthenticated, user } = useSelector(state => state.auth)
  const previousApprovalStatus = useRef(user?.approval_status)
  const dispatch = useDispatch()

  // Keep the document class in sync with the chosen theme
  useEffect(() => {
    document.documentElement.classList.toggle('dark', mode === 'dark')
  }, [mode])

  // Notify recruiter when their account gets approved
  useEffect(() => {
    if (user?.role === 'recruiter') {
      if (
        previousApprovalStatus.current &&
        previousApprovalStatus.current !== 'approved' &&
        user.approval_status === 'approved'
      ) {
        toast.success('Congratulations! Your recruiter account has been approved by admin.')
      }
    }
    previousApprovalStatus.current = user?.approval_status
  }, [user?.approval_status, user?.role])

  // Keep user info fresh: on mount and when the tab becomes visible again
  useEffect(() => {
    if (!isAuthenticated) return
    dispatch(fetchCurrentUser())
    let lastFetchTime = Date.now()

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        const now = Date.now()
        if (now - lastFetchTime > 15000) {
          lastFetchTime = now
          dispatch(fetchCurrentUser())
        }
      }
    }

    document.addEventListener('visibilitychange', handleVisibilityChange)
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange)
    }
  }, [dispatch, isAuthenticated])

  return (
    <>
      <Toaster position='top-right' />
      <Outlet />
    </>
  )
}

export default App
