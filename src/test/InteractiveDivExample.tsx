import React from 'react';

export const InteractiveDivExample: React.FC = () => {
  return (
    <div>
      <div onClick={() => alert('Clicked!')}> Click Me </div>
    </div>
  );
};

export default InteractiveDivExample;
