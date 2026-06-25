interface Props {
  mediaType: string;
  mediaUrl: string;
  serverUrl: string;
}

function getYouTubeId(url: string): string | null {
  const match = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([^&?/]+)/);
  return match ? match[1] : null;
}

export default function MediaPlayer({ mediaType, mediaUrl, serverUrl }: Props) {
  const fullUrl = mediaUrl.startsWith('http') ? mediaUrl : `${serverUrl}${mediaUrl}`;

  if (mediaType === 'youtube') {
    const videoId = getYouTubeId(mediaUrl);
    if (!videoId) return null;
    return (
      <div className="relative w-full" style={{ paddingBottom: '56.25%' }}>
        <iframe
          className="absolute inset-0 w-full h-full rounded-lg"
          src={`https://www.youtube.com/embed/${videoId}?autoplay=0`}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      </div>
    );
  }

  if (mediaType === 'image') {
    return (
      <img
        src={fullUrl}
        alt="Clue media"
        className="max-w-full max-h-[400px] mx-auto rounded-lg object-contain"
      />
    );
  }

  if (mediaType === 'video') {
    return (
      <video
        src={fullUrl}
        controls
        className="max-w-full max-h-[400px] mx-auto rounded-lg"
      />
    );
  }

  if (mediaType === 'audio') {
    return (
      <div className="flex items-center justify-center p-4 bg-jeopardy-darkBlue/40 rounded-lg">
        <audio src={fullUrl} controls className="w-full max-w-md" />
      </div>
    );
  }

  return null;
}
