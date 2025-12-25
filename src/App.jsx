import React, { useState, useEffect, useRef, useMemo } from 'react';

// Individual Cell Component
// Defined before the main component to avoid initialization errors
const Cell = React.memo(({ row, col, mousePos, cellSize, influenceRadius }) => {
  // Calculate the center position of this specific cell
  const cellCenterX = col * cellSize + cellSize / 2;
  const cellCenterY = row * cellSize + cellSize / 2;

  // Calculate distance from mouse to this cell's center
  const dist = Math.sqrt(
    Math.pow(mousePos.x - cellCenterX, 2) + 
    Math.pow(mousePos.y - cellCenterY, 2)
  );

  // Calculate style values based on distance
  let borderRadius = 0;
  let scale = 1;
  
  if (dist < influenceRadius) {
    // Normalize distance (0 to 1, where 0 is closest)
    const normalizedDist = dist / influenceRadius;
    const effectStrength = 1 - normalizedDist;
    const easedStrength = effectStrength * effectStrength; // Quadratic easing

    // Max border radius is 50% (circle)
    borderRadius = easedStrength * 50;

    // Scale down slightly to reveal the rainbow gradient behind
    scale = 1 - (easedStrength * 0.15); 
  }

  return (
    <div
      style={{
        width: `${cellSize}px`,
        height: `${cellSize}px`,
        backgroundColor: '#000', // Black cell covers the gradient until morphed
        borderRadius: `${borderRadius}%`,
        border: '1px solid rgba(255, 255, 255, 0.1)', // Subtle stroke
        transform: `scale(${scale})`,
        // Smooth transition for the "liquid" feel
        transition: 'border-radius 0.3s ease-out, transform 0.3s ease-out',
        willChange: 'border-radius, transform'
      }}
    />
  );
}, (prevProps, nextProps) => {
    // Custom comparison to optimize performance
    // Only re-render if the mouse is close enough to affect this cell
    // OR if the mouse was previously close enough
    const isClose = (pos, r, c, size, radius) => {
        const cx = c * size + size / 2;
        const cy = r * size + size / 2;
        const dist = Math.sqrt(Math.pow(pos.x - cx, 2) + Math.pow(pos.y - cy, 2));
        return dist < radius;
    };

    const wasClose = isClose(prevProps.mousePos, prevProps.row, prevProps.col, prevProps.cellSize, prevProps.influenceRadius);
    const isNowClose = isClose(nextProps.mousePos, nextProps.row, nextProps.col, nextProps.cellSize, nextProps.influenceRadius);

    // If it wasn't close and isn't close now, don't re-render (it stays a black square)
    if (!wasClose && !isNowClose) return true;
    
    // Otherwise, check if specific props changed
    return prevProps.mousePos.x === nextProps.mousePos.x && 
           prevProps.mousePos.y === nextProps.mousePos.y &&
           prevProps.cellSize === nextProps.cellSize;
});

const MorphingGrid = () => {
  const CELL_SIZE = 50; // Size of each cell in pixels
  const INFLUENCE_RADIUS = 250; // Radius of the hover effect

  const [mousePos, setMousePos] = useState({ x: -1000, y: -1000 });
  const [dimensions, setDimensions] = useState({ rows: 0, cols: 0 });
  const containerRef = useRef(null);

  // Initialize and handle resize
  useEffect(() => {
    const handleResize = () => {
      // Calculate how many columns and rows are needed to fill the screen
      // We use Math.ceil to ensure we cover the entire screen area
      setDimensions({
        cols: Math.ceil(window.innerWidth / CELL_SIZE),
        rows: Math.ceil(window.innerHeight / CELL_SIZE)
      });
    };

    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Track mouse movement
  const handleMouseMove = (e) => {
    // With full screen, clientX/Y are typically sufficient, 
    // but using getBoundingClientRect ensures accuracy if mounted within other layouts
    if (containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect();
        setMousePos({
            x: e.clientX - rect.left,
            y: e.clientY - rect.top,
        });
    }
  };

  const handleMouseLeave = () => {
    setMousePos({ x: -1000, y: -1000 });
  };

  // Generate grid cells based on dynamic dimensions
  const cells = useMemo(() => {
    const grid = [];
    if (dimensions.rows === 0) return grid;
    
    for (let row = 0; row < dimensions.rows; row++) {
      for (let col = 0; col < dimensions.cols; col++) {
        grid.push({ row, col, id: `${row}-${col}` });
      }
    }
    return grid;
  }, [dimensions]);

  // Prevent render if dimensions aren't ready to avoid css errors
  if (dimensions.cols === 0) return null;

  return (
    <div 
      ref={containerRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="relative w-full h-screen overflow-hidden bg-neutral-900 cursor-crosshair"
      style={{
        display: 'grid',
        // We use fixed pixel width for columns to ensure alignment matches our JS calculations
        gridTemplateColumns: `repeat(${dimensions.cols}, ${CELL_SIZE}px)`,
        width: '100%',
        height: '100vh',
        // The gradient background sits behind the cells and is revealed when they scale down
        background: 'linear-gradient(to bottom right, #ef4444, #f97316, #eab308, #22c55e, #3b82f6, #a855f7, #ec4899)', 
      }}
    >
      {cells.map((cell) => (
        <Cell 
          key={cell.id}
          row={cell.row} 
          col={cell.col} 
          mousePos={mousePos}
          cellSize={CELL_SIZE}
          influenceRadius={INFLUENCE_RADIUS}
        />
      ))}
    </div>
  );
};

export default MorphingGrid;