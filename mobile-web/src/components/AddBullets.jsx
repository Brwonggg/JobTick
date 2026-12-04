// Shown where a section has no bullets, so there is still something to click
function AddBullets({ onClick }) {
  return (
    <button type="button" className="add-bullets" onClick={onClick}>
      + Add bullet points
    </button>
  );
}

export default AddBullets;
