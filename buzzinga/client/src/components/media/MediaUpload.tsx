import { useState, useRef } from 'react';
import { api } from '../../utils/api';

interface Props {
  onUpload: (result: { mediaType: string; mediaUrl: string }) => void;
}

export default function MediaUpload({ onUpload }: Props) {
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleFile = async (file: File) => {
    setUploading(true);
    try {
      const result = await api.media.upload(file);
      onUpload(result);
    } catch (err: any) {
      alert('Upload failed: ' + err.message);
    }
    setUploading(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  };

  return (
    <div
      className={`border-2 border-dashed rounded-xl p-8 text-center transition-colors cursor-pointer ${
        dragOver ? 'border-jeopardy-gold bg-jeopardy-gold/10' : 'border-gray-600 hover:border-gray-500'
      }`}
      onDragOver={e => { e.preventDefault(); setDragOver(true); }}
      onDragLeave={() => setDragOver(false)}
      onDrop={handleDrop}
      onClick={() => fileRef.current?.click()}
    >
      <input
        ref={fileRef}
        type="file"
        className="hidden"
        accept="image/*,video/*,audio/*"
        onChange={e => {
          const file = e.target.files?.[0];
          if (file) handleFile(file);
        }}
      />
      {uploading ? (
        <div>
          <div className="w-8 h-8 border-4 border-jeopardy-gold border-t-transparent rounded-full animate-spin mx-auto mb-2" />
          <p className="text-gray-400">Uploading...</p>
        </div>
      ) : (
        <div>
          <div className="text-4xl mb-2">📁</div>
          <p className="text-gray-300">Drop a file here or click to browse</p>
          <p className="text-sm text-gray-500 mt-1">
            PNG, JPG, GIF, MP4, MP3, WAV (up to 100MB)
          </p>
        </div>
      )}
    </div>
  );
}
