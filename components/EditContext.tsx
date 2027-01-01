'use client'

import { createContext, useContext } from 'react'
import { useSession } from 'next-auth/react'

/**
 * Whether editing is available. True when:
 *   - local mode (`--dir` / `next dev`), or
 *   - localhost CLI with `--token`, or
 *   - a hosted OAuth deploy and the signed-in user is the repo owner.
 * The first two hold for every visitor, so the server renders them into the
 * page. The third is read from the session in the browser, which keeps the page
 * the same for everyone and so cacheable.
 */
const EditContext = createContext(false)

export function EditProvider({
  canEditWithoutSignIn,
  children,
}: {
  canEditWithoutSignIn: boolean
  children: React.ReactNode
}) {
  const { data: session } = useSession()
  return (
    <EditContext.Provider value={canEditWithoutSignIn || !!session?.canEdit}>{children}</EditContext.Provider>
  )
}

export function useCanEdit(): boolean {
  return useContext(EditContext)
}
