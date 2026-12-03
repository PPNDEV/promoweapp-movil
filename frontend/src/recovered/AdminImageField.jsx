// Recuperado de AdminImageField-AAlluDGh.js; ver RECOVERY.md.
import { m as loadReact, t as loadJsxRuntime } from "../vendor/react-vendor-Dn9scbJl.js";
import { M as Icon_M } from "../vendor/ui-vendor-C4Gx9-_f.js";
var n = loadJsxRuntime(), react = loadReact();
function r({
  label: e = `Imagen`,
  value: r = ``,
  selectedFile: i = null,
  onFileChange: a,
  onUrlChange: o,
  disabled: disabled = !1,
  showPreview = !0,
}) {
  const fieldId = react.useId();
  const [filePreview, setFilePreview] = react.useState(``);
  const [failedPreview, setFailedPreview] = react.useState(``);
  react.useEffect(() => {
    if (!i || !showPreview) {
      setFilePreview(``);
      return;
    }
    const url = URL.createObjectURL(i);
    setFilePreview(url);
    return () => URL.revokeObjectURL(url);
  }, [i, showPreview]);
  const preview = i ? filePreview : r;
  return (
    <div className={`modal-field`}>
      <label htmlFor={fieldId}>{e}</label>
      <div className={`admin-upload-row`}>
        <input
          type={`file`}
          id={fieldId}
          accept={`image/jpeg,image/png,image/webp,image/avif`}
          disabled={disabled}
          onChange={(e) => a(e.target.files?.[0] || null)}
        />
        <span>
          <Icon_M className={`inline-icon`} aria-hidden={`true`} />
          {i ? i.name : r ? `Imagen publicada` : `Selecciona una imagen`}
        </span>
      </div>
      <input
        type={`url`}
        aria-label={`${e}: URL alternativa`}
        disabled={disabled}
        value={r || ``}
        onChange={(e) => o(e.target.value)}
        placeholder={`URL alternativa de imagen`}
      />
      {showPreview && preview && (
        <div className={`admin-image-field-preview`}>
          {failedPreview === preview ? (
            <span role={`status`}>{`No se pudo mostrar esta imagen.`}</span>
          ) : (
            <img src={preview} alt={`Vista previa: ${e}`} onError={() => setFailedPreview(preview)} />
          )}
        </div>
      )}
    </div>
  );
}
export { r as t };
