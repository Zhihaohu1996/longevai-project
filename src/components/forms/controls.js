import OptionSingle from '../capture/OptionSingle'
import Scale0to10 from '../capture/Scale0to10'
import ChipMulti from '../capture/ChipMulti'
import NumberValidated from '../capture/NumberValidated'
import Stopwatch from '../capture/Stopwatch'
import SuggestedText from '../capture/SuggestedText'
import ResidentQuote from '../capture/ResidentQuote'

/**
 * The eight capture components of Manual §4, mapped by the `tipo` a reactivo
 * declares. Kept in one place so a form and a scale render the same question
 * the same way.
 *
 * "No se inventan controles nuevos: si un dato no cabe en uno de estos, se
 * rediseña la pregunta." A tipo missing from this map is therefore a defect to
 * surface, not a question to skip — callers render it as an error.
 *
 * BODY_MAP is deliberately absent. The Manual's row for it reads, in full,
 * "Mapa corporal | Localización del dolor o la lesión | Silueta tocable, marca
 * el punto y el lado" — and that silhouette is published nowhere: the word
 * "silueta" appears exactly once across the nine documents, with no figure, no
 * views, no zones and no side enumeration. F-01's booklet captures the same
 * reactivo as six printed options plus a free "Lado y detalle:" line, which is
 * not the same control. Reconciling the two is Clinical Direction's call.
 *
 * META is not one of the eight — it is a small composite of three fields the
 * spec requires together (indicador + valor + semana), so the form renders it
 * itself.
 */
export const CONTROLS = {
  OPTION_SINGLE: OptionSingle,
  SCALE_0_10: Scale0to10,
  CHIP_MULTI: ChipMulti,
  NUMBER: NumberValidated,
  TIMED: Stopwatch,
  TEXT: SuggestedText,
  QUOTE: ResidentQuote,
}
