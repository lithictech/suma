import api from "../api";
import Alert from "../components/Alert";
import FormSuccess from "../components/FormSuccess";
import Preferences from "../components/Preferences";
import { t } from "../localization";
import useUser from "../state/useUser";
import React from "react";

export default function PreferencesAuthed() {
  const { user, setUser } = useUser();
  const [saved, setSaved] = React.useState(false);

  function handleApiSubmit(prefs) {
    return api.updatePreferences(prefs);
  }

  function handleSaved(r) {
    setSaved(true);
    setUser(r.data);
  }

  return (
    <Preferences user={user} onApiSubmit={handleApiSubmit} onSaved={handleSaved}>
      {/* One live region that is always on the page announces the save (4.1.3).
      The visible alert is not one itself: as an alert holding a status, it was read
      twice, together with its close button. */}
      <p role="status" className="visually-hidden">
        {saved ? t("preferences.success") : ""}
      </p>
      {saved && (
        <Alert
          variant="success"
          className="mt-4 mb-0"
          dismissible
          onClose={() => setSaved(false)}
          // No transition, so the role below reaches the element.
          transition={false}
          role={undefined}
        >
          <FormSuccess message="preferences.success" className="mb-0" silent />
        </Alert>
      )}
    </Preferences>
  );
}
