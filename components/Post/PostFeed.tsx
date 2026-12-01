import React from 'react'

// Who is looking at the feed; undefined while the current user loads
export type PostFeedViewer = 'member' | 'non-member' | 'visitor'

interface PostFeedProps {
  projectId: number
  viewer?: PostFeedViewer
  // Shown to non-members who can still ask to join
  onRequestToJoin?: () => void
}

const PostFeed = (_props: PostFeedProps) => null

export default PostFeed
