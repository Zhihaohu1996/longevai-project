import { useState } from 'react'
import { useResidents } from './nursing'

/**
 * The resident picker shared by every live-data panel: the derived-default
 * selection (first real resident until the user picks one — no effect, no
 * flash) and the roster-loading flag the panels gate their empty state on.
 * Pass `fixedId` to bind to an already-selected resident (embedded mode).
 */
export function useResidentPicker(fixedId = null) {
  const { residents, isLoading: residentsLoading } = useResidents()
  const [selected, setSelected] = useState('')
  const residentId = fixedId || selected || residents[0]?.id || null
  return { residents, residentsLoading, residentId, selected, setSelected }
}
