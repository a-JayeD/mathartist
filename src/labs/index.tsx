import { Component, type ReactNode } from 'react'
import Lab01 from './Lab01'
import Lab02 from './Lab02'
import Lab03 from './Lab03'
import Lab04 from './Lab04'
import Lab05 from './Lab05'
import Lab06 from './Lab06'
import Lab07 from './Lab07'
import Lab08 from './Lab08'
import Lab09 from './Lab09'
import Lab10 from './Lab10'
import Lab11 from './Lab11'
import Lab12 from './Lab12'
import Lab13 from './Lab13'
import Lab14 from './Lab14'
import Lab15 from './Lab15'
import Lab16 from './Lab16'
import Lab17 from './Lab17'
import type { LabProps } from './types'

class LabErrorBoundary extends Component<{ children: ReactNode }, { hasError: boolean }> {
  state = { hasError: false }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="box mistake center">
          <h4>ল্যাবটি লোড করতে সমস্যা হয়েছে</h4>
          <button
            type="button"
            className="btn soft sm"
            onClick={() => this.setState({ hasError: false })}
          >
            আবার চেষ্টা করো ↻
          </button>
        </div>
      )
    }
    return this.props.children
  }
}

interface ChapterLabProps extends LabProps {
  chapterId: number
}

export function ChapterLab({ chapterId, onSolve, solved }: ChapterLabProps) {
  const props: LabProps = { onSolve, solved }
  return (
    <LabErrorBoundary key={chapterId}>
      {chapterId === 1 && <Lab01 {...props} />}
      {chapterId === 2 && <Lab02 {...props} />}
      {chapterId === 3 && <Lab03 {...props} />}
      {chapterId === 4 && <Lab04 {...props} />}
      {chapterId === 5 && <Lab05 {...props} />}
      {chapterId === 6 && <Lab06 {...props} />}
      {chapterId === 7 && <Lab07 {...props} />}
      {chapterId === 8 && <Lab08 {...props} />}
      {chapterId === 9 && <Lab09 {...props} />}
      {chapterId === 10 && <Lab10 {...props} />}
      {chapterId === 11 && <Lab11 {...props} />}
      {chapterId === 12 && <Lab12 {...props} />}
      {chapterId === 13 && <Lab13 {...props} />}
      {chapterId === 14 && <Lab14 {...props} />}
      {chapterId === 15 && <Lab15 {...props} />}
      {chapterId === 16 && <Lab16 {...props} />}
      {chapterId === 17 && <Lab17 {...props} />}
    </LabErrorBoundary>
  )
}
