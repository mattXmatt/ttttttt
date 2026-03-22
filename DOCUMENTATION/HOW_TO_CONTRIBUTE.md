# HOW_TO_CONTRIBUTE


## 2. Front-End

### Project Structure
- `src/components/`: reusable components
- `src/pages/`: main pages
- `src/utils/`: utilities, contexts, APIs

### How to Add a Service to the Table
1. **Create the service component**
    - In `src/components/service_connected/`, create a new file (e.g., `MyServiceBox.tsx`).
    - Example:
       ```tsx
       export default function MyServiceBox() {
          return <div>My new service</div>;
       }
       ```

2. **Add the service to the table**
    - Open the component that displays the service table (e.g., `ServiceTable.tsx`).

3. **Update service data**
    - If the service should appear dynamically, add its info to the data file (e.g., `services.tsx`).
    - Example:
       ```tsx
       export const SERVICES = [
          // ...existing services
          {
            name: "Reddit",
            color: "#FF4500",
            image: "images/white_icon/reddit-white-icon.png",
          },
       ];
       ```

4. **Check the display**
    - Restart the front-end and verify that your service appears in the table.

### Best Practices
- Use clear file and component names
- Comment your code if needed
- Respect the project structure
- Test your changes

### How to Propose a Contribution
1. Create a new branch:
    ```bash
    git checkout -b feat/add-service
    ```
2. Commit your changes:
    ```bash
    git add .
    git commit -m "Add MyService to the table"
    ```
3. Push the branch:
    ```bash
    git push origin feat/add-service
    ```
4. Open a Pull Request on GitHub

### Contact
For any questions, contact the front-end team or open an issue on the repository

thomas.ly-bingler@epitech.eu
maxime.decool-marques@epitech.eu

