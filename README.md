# LifeSync
Organize your life. Simplify your day.

## Try it
[Open the live demo](https://saikeerthana1807.github.io/LifeSync/). Sign up with a name, email and password or log in to an existing planner. GitHub Pages stores each planner encrypted in the current browser profile. Use a unique password. There is no email verification, password recovery or cross-device sync on Pages. Clearing site data removes local accounts. Log out before leaving a shared device. Old demo data is never assigned to a new account.

For accounts and household sharing, use Java 21 or later. Install Maven 3.9 or later. Run the following from the project directory and open http://127.0.0.1:8787 in a browser.

    mvn package
    java -jar target/lifesync-1.jar

Choose Sign up to create a server account and start with a blank planner. Server accounts are separate from browser accounts. Keep the terminal open while using the app. Stop it with Control-C. The embedded H2 database lives in ./data. Keep that directory private and back it up before moving the application.

## MySQL
Use an empty database named lifesync and a dedicated MySQL user with privileges limited to that database. The application creates its tables at startup. In zsh run the following with your database username.

    export DB_URL='jdbc:mysql://localhost:3306/lifesync'
    export DB_USER='lifesync'
    read -rs 'DB_PASSWORD?Database password '
    export DB_PASSWORD
    mvn package
    java -jar target/lifesync-1.jar

Switching databases does not migrate data. Rebuild using Maven 3.9 and Java 21 or newer with mvn clean package. The new executable is target/lifesync-1.jar.

## Planning and sharing
Add tasks with durations and priorities. Reserve appointments or fixed blocks for commitments. Use Smart Planner to preview a day and apply it. The planner uses the chosen hours, including past hours. Adjust the start time for the rest of today. Mark flexible work postponed and generate another plan. Repeating entries generate the next occurrence when completed.

Create a household and share the invitation code privately with another registered member. Choose Household visibility when adding entries. All members can edit shared records. Refresh to see changes from another session. Manual member labels are for assigning tasks only.

## Scope
This is a local project build. The API uses Spring Boot, BCrypt, HTTP sessions and JPA. Personal and shared data are separate versioned JSON records. In-app reminders cover upcoming and overdue dates. No external alerts, password recovery, administrator console, receipt uploads, automatic chore rotation or monthly calendar grid. Review access controls and add production safeguards before exposing the local server publicly.
