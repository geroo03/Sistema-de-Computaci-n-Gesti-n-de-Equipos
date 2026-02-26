const Card = ({ children, className = '', hover = false }) => {
  return (
    <div
      className={`
        bg-white rounded-lg sm:rounded-xl shadow-md p-4 sm:p-6
        ${hover ? 'hover:shadow-lg transition-shadow duration-300' : ''}
        ${className}
      `}
    >
      {children}
    </div>
  );
};

export default Card;
