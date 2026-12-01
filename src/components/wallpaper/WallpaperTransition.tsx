import React, { useEffect, useState } from 'react';
import { WallpaperTransitionType } from '../../types';

interface WallpaperTransitionProps {
  imageUrl: string;
  transitionType: WallpaperTransitionType;
  blurAmount: number;
  brightness: number;
}

export const WallpaperTransition: React.FC<WallpaperTransitionProps> = ({
  imageUrl,
  transitionType,
  blurAmount,
  brightness,
}) => {
  const [activeLayer, setActiveLayer] = useState<'a' | 'b'>('a');
  const [layerA, setLayerA] = useState<string>(imageUrl);
  const [layerB, setLayerB] = useState<string>(imageUrl);

  useEffect(() => {
    if (activeLayer === 'a' && imageUrl !== layerA) {
      setLayerB(imageUrl);
      setActiveLayer('b');
    } else if (activeLayer === 'b' && imageUrl !== layerB) {
      setLayerA(imageUrl);
      setActiveLayer('a');
    }
  }, [imageUrl, activeLayer, layerA, layerB]);

  const getTransitionClasses = (isActive: boolean) => {
    const base = 'absolute inset-0 bg-cover bg-center will-change-transform,opacity,filter';
    switch (transitionType) {
      case 'blur':
        return `${base} transition-all duration-700 ease-out ${
          isActive ? 'opacity-100 scale-100' : 'opacity-0 scale-105 blur-xl'
        }`;
      case 'zoom-in':
        return `${base} transition-all duration-700 ease-out ${
          isActive ? 'opacity-100 scale-100' : 'opacity-0 scale-90'
        }`;
      case 'zoom-out':
        return `${base} transition-all duration-700 ease-out ${
          isActive ? 'opacity-100 scale-100' : 'opacity-0 scale-110'
        }`;
      case 'ken-burns':
        return `${base} transition-opacity duration-1000 ease-in-out ${
          isActive ? 'opacity-100 animate-ken-burns' : 'opacity-0'
        }`;
      case 'liquid':
        return `${base} transition-all duration-1000 cubic-bezier(0.16,1,0.3,1) ${
          isActive ? 'opacity-100 scale-100 rotate-0' : 'opacity-0 scale-105'
        }`;
      case 'soft-fade':
        return `${base} transition-opacity duration-1000 ease-in-out ${
          isActive ? 'opacity-100' : 'opacity-0'
        }`;
      case 'aurora':
        return `${base} transition-all duration-1000 ease-out ${
          isActive ? 'opacity-100 saturate-100' : 'opacity-0 saturate-150 scale-105'
        }`;
      case 'crossfade':
      default:
        return `${base} transition-opacity duration-700 ease-out ${
          isActive ? 'opacity-100' : 'opacity-0'
        }`;
    }
  };

  const filterStyle = {
    filter: `blur(${blurAmount}px) brightness(${brightness}%)`,
  };

  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none select-none">
      <div
        className={getTransitionClasses(activeLayer === 'a')}
        style={{ backgroundImage: `url("${layerA}")`, ...filterStyle }}
      />
      <div
        className={getTransitionClasses(activeLayer === 'b')}
        style={{ backgroundImage: `url("${layerB}")`, ...filterStyle }}
      />
    </div>
  );
};
