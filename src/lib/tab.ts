/** The browser is not showing this tab: nobody would see what a read in the background brings. */
export const tabHidden = (): boolean => document.visibilityState === 'hidden'
