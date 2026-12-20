import { NextResponse } from 'next/server'

// Log-and-redirect: the request to /go/spotify is recorded by proxy.ts
// (visitor logging middleware), then the visitor is sent on to Spotify.
const SPOTIFY_URL =
  'https://open.spotify.com/user/l8h2px8wiq8ev7lbjx0o0w0yd?si=eaddae88241a4acb'

export function GET() {
  return NextResponse.redirect(SPOTIFY_URL)
}
