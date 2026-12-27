import { File, FileAudio, FileText, FileVideo, Image } from 'lucide-react';
import type { AssetFileType } from '../types/cloud.ts';

interface FileTypeVisual {
  label: string;
  shortLabel: string;
  color: string;
  surfaceClass: string;
  iconClass: string;
}

export const FILE_TYPE_VISUALS: Record<AssetFileType, FileTypeVisual> = {
  img: {
    label: 'Image',
    shortLabel: 'Images',
    color: '#1a73e8',
    surfaceClass: 'bg-blue-50',
    iconClass: 'text-blue-600',
  },
  pdf: {
    label: 'PDF',
    shortLabel: 'PDF',
    color: '#dc2626',
    surfaceClass: 'bg-red-50',
    iconClass: 'text-red-600',
  },
  music: {
    label: 'Audio',
    shortLabel: 'Audio',
    color: '#0f766e',
    surfaceClass: 'bg-teal-50',
    iconClass: 'text-teal-700',
  },
  video: {
    label: 'Video',
    shortLabel: 'Video',
    color: '#7c3aed',
    surfaceClass: 'bg-violet-50',
    iconClass: 'text-violet-600',
  },
  other: {
    label: 'Other',
    shortLabel: 'Other',
    color: '#475569',
    surfaceClass: 'bg-slate-100',
    iconClass: 'text-slate-600',
  },
};

export function FileTypeIcon({
  fileType,
  className = 'w-5 h-5',
}: {
  fileType: AssetFileType;
  className?: string;
}) {
  const iconClass = `${className} ${FILE_TYPE_VISUALS[fileType]?.iconClass ?? 'text-slate-600'}`;
  switch (fileType) {
    case 'img':
      return <Image className={iconClass} aria-hidden="true" />;
    case 'pdf':
      return <FileText className={iconClass} aria-hidden="true" />;
    case 'music':
      return <FileAudio className={iconClass} aria-hidden="true" />;
    case 'video':
      return <FileVideo className={iconClass} aria-hidden="true" />;
    default:
      return <File className={iconClass} aria-hidden="true" />;
  }
}
