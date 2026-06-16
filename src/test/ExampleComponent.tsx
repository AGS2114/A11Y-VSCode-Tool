import React from "react";

export const ExampleComponent: React.FC = () => {
  return (
    <div>
      <img src="example.jpg" />
      <p style={{ color: "#ccc", backgroundColor: "#fff" }}>
        Low contrast text example
      </p>
      <form>
        <input type="text" placeholder="Name" />
      </form>
    </div>
  );
};

export default ExampleComponent;
