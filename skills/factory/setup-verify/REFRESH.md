# Refreshing a verify skill

The app moved on. Bring `verify-<app>` back in line with it, and edit nothing outside that skill's folder.

1. **Compare.** Start one read-only sub-agent per journey, each with a fresh context window. Each reads the code behind its journey and reports what no longer matches, citing the file. Also list anything a person can now do that no journey covers.
2. **Drive.** Run the health check, then every journey, for real. Do this even when the comparison found nothing.
3. **Sort each failure.**
   - The journey describes something that changed on purpose: update the journey.
   - The app works and the script cannot drive it: fix the script and run it again.
   - The app is broken: report it to the user, and leave the journey failing.
4. **Report.** Journeys that passed, journeys you changed and why, and app problems you found.

Done when every journey has been driven since your last edit.
