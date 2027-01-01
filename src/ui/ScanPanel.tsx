import { useRef, useState, useEffect } from 'react';
import { useCubeStore } from './store';
import { DEFAULT_COLOR_NAMES, type Face } from '../model';

export function ScanPanel() {
  const cubeSize = useCubeStore((s) => s.cubeSize);
  const setCurrentTab = useCubeStore((s) => s.setCurrentTab);
  const setWorkflowStep = useCubeStore((s) => s.setWorkflowStep);

  const videoRef = useRef<HTMLVideoElement>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [scannedFaceIndex, setScannedFaceIndex] = useState(0);

  const faceNames: Face[] = ['U', 'R', 'F', 'D', 'L', 'B'];

  useEffect(() => {
    let stream: MediaStream | null = null;
    navigator.mediaDevices?.getUserMedia({ video: { facingMode: 'environment' } })
      .then((s) => {
        stream = s;
        if (videoRef.current) {
          videoRef.current.srcObject = s;
          videoRef.current.play();
        }
      })
      .catch(() => {
        setCameraError('Camera access unavailable. You can use Paint Mode to paint colors manually.');
      });

    return () => {
      if (stream) {
        stream.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  const handleCaptureFace = () => {
    // Simulated scan capture with fallback to valid scheme or manual paint
    if (scannedFaceIndex < 5) {
      setScannedFaceIndex((prev) => prev + 1);
    } else {
      // Completed all 6 faces
      setCurrentTab('3d');
      setWorkflowStep(2);
    }
  };

  return (
    <div className="scan-panel-container">
      <div className="scan-header">
        <h3>Camera Scan ({cubeSize}x{cubeSize})</h3>
        <p className="scan-instructions">
          Hold face <strong>{faceNames[scannedFaceIndex]} ({DEFAULT_COLOR_NAMES[faceNames[scannedFaceIndex]]})</strong> in front of the camera and tap Capture.
        </p>
      </div>

      <div className="video-viewport">
        {cameraError ? (
          <div className="camera-error-message">
            <p>{cameraError}</p>
            <button className="btn-scramble-big" onClick={() => setCurrentTab('flat')}>
              Switch to Flat Net Painter
            </button>
          </div>
        ) : (
          <>
            <video ref={videoRef} playsInline muted className="camera-video" />
            <div className={`scan-overlay-grid grid-${cubeSize}x${cubeSize}`}>
              {Array.from({ length: cubeSize * cubeSize }).map((_, i) => (
                <div key={i} className="scan-grid-cell" />
              ))}
            </div>
          </>
        )}
      </div>

      <div className="scan-footer-controls">
        <button
          className="btn-capture-face"
          onClick={handleCaptureFace}
          disabled={!!cameraError}
        >
          📷 Capture Face {scannedFaceIndex + 1} of 6
        </button>
        <button
          className="action-link-btn"
          onClick={() => {
            setCurrentTab('3d');
            setWorkflowStep(1);
          }}
        >
          Switch to Manual Paint Mode
        </button>
      </div>
    </div>
  );
}
