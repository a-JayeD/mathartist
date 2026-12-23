export interface LabProps {
  /** Called once when the learner completes this lab's mini interactive challenge. */
  onSolve?: () => void
  /** Whether the learner has already solved this lab's challenge. */
  solved?: boolean
}
