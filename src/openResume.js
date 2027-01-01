// any button can ask for the resume window (see components/Resume.jsx)
export const openResume = () => window.dispatchEvent(new Event('open-resume'))
