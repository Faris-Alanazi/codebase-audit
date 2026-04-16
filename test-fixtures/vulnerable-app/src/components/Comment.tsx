// TEST FIXTURE — Deliberately vulnerable for audit testing
// Contains: S2 (XSS via innerHTML), R6 (null access), R9 (race condition),
// P7 (memory leak), T1 (no tests), O5 (console.log)

import React, { useEffect, useState } from 'react'

interface CommentProps {
  commentId: string
}

export function Comment({ commentId }: CommentProps) {
  const [comment, setComment] = useState<any>(null) // Type safety: using 'any'
  const [likes, setLikes] = useState(0)

  useEffect(() => {
    // P7: Memory leak — addEventListener without cleanup
    window.addEventListener('scroll', handleScroll)

    // R14: No timeout on fetch
    fetch(`/api/comments/${commentId}`)
      .then(res => res.json())
      .then(data => setComment(data))
    // R5: No .catch() on promise chain
  }, [commentId])

  function handleScroll() {
    console.log('scrolled') // O5: console instead of logger
  }

  // R9: Race condition — concurrent likes can lose updates
  async function handleLike() {
    const current = likes
    // Simulating API call without lock — two rapid clicks both read same value
    await fetch(`/api/comments/${commentId}/like`, { method: 'POST' })
    setLikes(current + 1) // Uses stale value
  }

  // R6: No null check — comment might not be loaded yet
  const authorName = comment.author.name

  return (
    <div>
      <h3>{authorName}</h3>
      {/* S2: XSS — rendering user content as raw HTML */}
      <div dangerouslySetInnerHTML={{ __html: comment.body }} />
      <button onClick={handleLike}>Like ({likes})</button>
    </div>
  )
}
