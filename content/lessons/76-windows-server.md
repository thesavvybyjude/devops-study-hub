---
id: windows-server
title: "Windows Server and PowerShell"
group: Foundations
order: 76
level: beginner → intermediate
time: 14h
summary: The Windows half of the job: PowerShell objects and scripts, permissions, services and logs, Active Directory, Group Policy, networking, IIS, and managing many servers from Linux tools
clear: true
---

## Overview
Many companies run Linux for their apps and Windows for almost everything else: logins, file shares, office machines, and older .NET systems. A DevOps engineer who can only work on one side is stuck as soon as a pipeline has to cross over.

You do not need to become a Windows administrator. You need to log in without fear, find out what is wrong, change it with a script instead of the mouse, and understand the words Active Directory and Group Policy when somebody says them in a meeting.

PowerShell is the thread through all of it, and it also runs on Linux and macOS. The first four examples here were run on PowerShell 7 on Linux. The ones that need a real Windows Server say so.

**You will be able to:**
- Use PowerShell to find, filter and change things, and write a safe script.
- Read services, processes and event logs on a Windows server.
- Explain domains, organisational units, groups and Group Policy.
- Host a site on IIS and manage Windows machines with remoting or Ansible.

**Before you start:** You can use a terminal ([Linux for DevOps](#linux)), you know what DNS and ports are ([Networking Essentials](#networking)), and you have written a small script ([Shell Scripting](#scripting)). For the server labs, use a Windows Server evaluation copy in a VM, or a cloud VM you delete afterwards.

## Why it matters
**Before:** a pipeline deploys to forty Linux servers in one minute. Then somebody opens a remote desktop and clicks through the same change on six Windows servers, one by one. The fifth is missed.

**After:** the Windows servers sit in the same inventory. One playbook changes all of them, and the change is in Git.

**Real-world example:** a new employee cannot open a shared folder. The folder permissions look right. The engineer checks group membership, finds the person was never added to the finance group, adds them, and asks them to sign in again. Two minutes, no change to the folder, and the next new employee works because the fix was the group and not the person.

## Diagram
```mermaid
flowchart LR
    A[You<br/>PowerShell or Ansible] --> B[Domain controller<br/>who you are]
    B --> C[Group Policy<br/>how machines are set]
    C --> D[Servers<br/>IIS, files, SQL]
    A --> D
    D --> E[Event logs<br/>what happened]
```
The domain controller answers who you are, policy decides how machines are set up, and the servers do the work.

## Core concepts
### Windows Server and how you reach it
**Windows Server** is the server edition of Windows. You meet it wherever a company uses Active Directory, Microsoft SQL Server, .NET Framework apps, or file and print shares. The current long-term release is Windows Server 2025, and 2022 and 2019 are still everywhere.

When you install it you choose one of two forms. **Server Core** has no desktop: only a command line. It is smaller, needs fewer updates and gives an attacker less to aim at. **Desktop Experience** has the normal windows and is easier for some older software.

You reach a server in four ways:

- **RDP** (port 3389): the full desktop, for one person clicking
- **PowerShell remoting over WinRM** (ports 5985 and 5986): commands and scripts, the traditional way to automate
- **SSH** (port 22): included with Windows Server 2025 and an optional feature before that. You still have to turn it on
- **Windows Admin Center**: a web page for managing many servers

Use the desktop to look around and learn. Use the other three to change things, because they can be repeated and written down.

<!-- simple: Windows Server is Windows built to serve many people instead of one. You can visit it with a full desktop, or just send it written orders. Orders are better, because you can send the same ones to fifty servers. -->
<!-- deep: WinRM is Microsoft's version of the WS-Management standard, over HTTP on 5985 or HTTPS on 5986. Inside a domain it uses Kerberos, and the session is encrypted even on 5985. Editions differ mainly in how many Windows VMs the licence covers. Roles such as DNS or IIS are added with Install-WindowsFeature. -->

### PowerShell passes objects, not text
**PowerShell** is a shell and a scripting language. Two versions live side by side. **Windows PowerShell 5.1** comes with Windows and runs as `powershell`. **PowerShell 7** is newer, open source, runs on Windows, Linux and macOS, and starts with `pwsh`. Install 7 for new work, and expect some older Windows modules to need 5.1.

The big idea is the pipeline. In Bash, `ps | grep` passes lines of text, so you cut out columns and hope the layout stays the same. In PowerShell each command passes **objects**. A process object knows its Name, Id, CPU and memory, and the next command asks for them by name.

- `Where-Object` keeps the ones you want
- `Sort-Object` puts them in order
- `Select-Object` picks properties, or the first few
- `ForEach-Object` does something to each one

Do your formatting last. `Format-Table` turns objects into something to look at, and after that there is nothing left for another command to work with.

<!-- simple: Bash passes notes, and you have to read the handwriting. PowerShell passes the actual box, with labels on every drawer. You just say which drawer. -->
<!-- deep: Cmdlets emit .NET objects. The pipeline binds them to the next command's parameters by value or by property name. `Export-Csv`, `ConvertTo-Json` and `Out-File` turn objects into text at the edge of the script. Comparison operators are words: -eq, -ne, -gt, -lt, -like, -match, and they ignore case by default. -->

### Find any command without memorising
Nobody remembers thousands of commands. PowerShell is built so you can guess and then check.

Every command (a **cmdlet**) is named **Verb-Noun**, with a small set of approved verbs: Get, Set, New, Remove, Start, Stop, Restart, Test. If you know `Get-Service`, you can guess `Restart-Service`.

Three commands find the rest:

- `Get-Command *dns*` finds commands by part of the name
- `Get-Help Restart-Service -Examples` shows how to use one. Run `Update-Help` once as administrator to download the full pages
- `Get-Member` shows what an object contains

Two switches save careers. `-WhatIf` prints what a command would do and changes nothing. `-Confirm` asks before each change. Most commands that change something accept both.

Short names exist too: `ls`, `cd`, `cat` and `ps` are **aliases**. Use them when typing, and write the full names in scripts so the next person can read them.

<!-- simple: It is a library where every book title is an action and a thing. Once you know the shelf rules, you can find a book you have never heard of. And -WhatIf lets you read the last page before you act. -->
<!-- deep: `Get-Verb` lists the approved verbs. Commands come from modules, which load on first use from the folders in $env:PSModulePath; `Install-Module` or `Install-PSResource` gets more from the PowerShell Gallery. -WhatIf works only when the command's author supports ShouldProcess, so test it on something harmless first. -->

### Files, shares and NTFS permissions
On Windows each drive has a letter, and paths use a backslash: `C:\inetpub\wwwroot`. PowerShell accepts forward slashes too.

Permissions live in a list attached to each file or folder, the **ACL**. Each line of the list, an **ACE**, says who, what, and allow or deny. The common rights are Read, Modify and Full control. A folder normally passes its list down to everything inside it, which is called **inheritance**.

Linux has one owner, one group and everyone else. NTFS can name as many groups as you like.

A folder shared on the network has **two** lists: the share permission and the NTFS permission. Over the network both are checked and **the stricter one wins**. The usual practice is to keep the share simple and do the real work in NTFS.

- Give rights to **groups**, never to single people
- An explicit **Deny** beats an Allow, so use it almost never
- Group changes take effect at the **next sign-in**

The admin tools are `Get-Acl`, `Set-Acl` and the older but handy `icacls`.

<!-- simple: The folder has a guest list on the door. If the folder is shared, there is also a guest list at the gate. You must be on both, and the strictest guard decides what you may do. -->
<!-- deep: Each account and group has a SID, and the ACL stores SIDs, not names, which is why deleting and recreating a user does not bring access back. At sign-in Windows builds an access token with the user's group SIDs; that token does not change until the next sign-in. Shares use SMB on TCP 445. -->

### Services, processes and event logs
A Windows **service** is a program that runs in the background without anybody signed in, just like a systemd unit. Each one has a start type (Automatic, Manual, Disabled), an account it runs as, and rules for what to do when it crashes.

`Get-Service` lists them and `Restart-Service` restarts one. `Get-Process` shows what is running now, and `Stop-Process` ends it.

When something fails, Windows writes to the **event log**. Two logs answer most questions: **System** (services, drivers, restarts) and **Application** (your software). **Security** records sign-ins and needs administrator rights. Every entry has a time, a level, a source and an **event ID** you can search for.

- `Get-WinEvent -LogName System -MaxEvents 20`
- Use `-FilterHashtable` with a level and a start time, so Windows does the filtering and you do not wait

Start from the time it broke, read backwards, and stop at the **first** error. The later ones are usually results of it.

<!-- simple: Services are the night staff: they work whether or not anybody is watching. The event log is their diary. When the shop is closed in the morning, read the diary before you wake anyone. -->
<!-- deep: The Service Control Manager starts services and writes to the System log; event 7000 and 7034 are common for "failed to start" and "ended unexpectedly". Sign-ins appear in the Security log as 4624 (success) and 4625 (failure). Services should run under virtual accounts or group managed service accounts rather than a person's account. -->

### Scripts that behave: parameters, errors and exit codes
A PowerShell script is a `.ps1` file. Good ones share five habits.

1. **Parameters at the top**, with types and checks, so a wrong value is refused before anything happens.
2. **`$ErrorActionPreference = 'Stop'`**, because many errors are otherwise printed and then ignored.
3. **`try` and `catch`** around the part that can fail, with a message that helps.
4. **An exit code.** Pipelines read `exit 1` as failure. Programs that are not PowerShell report through `$LASTEXITCODE`.
5. **Objects as output**, so somebody else can sort or export them.

Windows also has an **execution policy**. It decides which scripts may start: `RemoteSigned` lets your own scripts run and wants a signature on downloaded ones. It is a seat belt against accidents, not a security wall, so do not switch it off for everybody.

Keep secrets out of the script. Use the SecretManagement module, a vault, or your pipeline's secret store.

<!-- simple: A good script is like a good form: it refuses a wrong answer straight away, it tells you what went wrong, and it does not carry on as if nothing happened. -->
<!-- deep: PowerShell separates terminating errors, which catch can handle, from non-terminating ones, which it cannot unless you use -ErrorAction Stop. Since 7.4 you can set $PSNativeCommandUseErrorActionPreference so that failing external programs also raise errors. Set-StrictMode -Version Latest catches misspelled variables. -->

### Active Directory: who is who
In a small office each PC keeps its own list of users. With two hundred PCs that is impossible, so companies keep one list for everybody. **Active Directory (AD)** is that list. It holds users, groups, computers and more, and the group of machines that trust it is a **domain**.

The servers that hold the list are **domain controllers**. Run at least two, because without one nobody can sign in. Machines find them through **DNS**, so a broken DNS setting looks like a broken login.

Inside the domain, objects are kept in **organisational units (OUs)**, such as Lagos or Servers. An OU is where you apply policy and hand out admin work. A **security group** is what you use to give access. The two are often mixed up: *OUs are for managing, groups are for access*.

Signing in uses **Kerberos**. You prove who you are once, receive a ticket, and show tickets instead of your password after that. Kerberos needs clocks to agree within about five minutes.

In the cloud, **Microsoft Entra ID** does a similar job for web apps and Microsoft 365. It is a different product, and many companies connect the two.

<!-- simple: AD is the reception desk of the company. It knows every person and every door. You show your ID once in the morning, you get a pass, and the doors look at the pass. -->
<!-- deep: A forest is the security boundary and contains one or more domains; trusts connect them. Controllers replicate changes to each other, while five special FSMO roles exist on one controller at a time. The ticket-granting ticket comes from the KDC on a domain controller, and service tickets are requested per service. Protect controllers like the crown jewels. -->

### Group Policy: settings for every machine
You have two hundred computers. All of them must lock after ten minutes, use the company update server and block an old protocol. **Group Policy** does it from one place.

A **Group Policy Object (GPO)** is a set of settings. You **link** it to a site, a domain or an OU, and every computer or user underneath receives it. Computers ask for changes when they start and then about every 90 minutes, and `gpupdate /force` asks at once.

Several policies can touch the same setting, so there is an order: **Local, Site, Domain, OU**. The last one applied wins, which means the OU closest to the machine normally decides. *Enforced* on a link and *Block inheritance* on an OU change that, and both make life harder, so keep them rare.

When a setting does not arrive, do not guess. `gpresult /r` lists what was applied and what was refused, and `gpresult /h report.html` writes a full report.

- One policy per purpose, with a clear name
- Test on an OU with three machines first
- Machines that are not in a domain are managed with **Intune** or a tool such as Ansible

<!-- simple: Group Policy is the house rules, pinned to the door of each floor. Rules for the building, then rules for the floor, then rules for the room. If they disagree, the note nearest to you is the one you follow. -->
<!-- deep: A GPO is stored in two parts: one in AD and one in the SYSVOL share, which is replicated between controllers. Security filtering and WMI filters limit who receives it. Loopback processing applies user settings based on the computer, useful for shared terminals. Preferences set a value once, while policies keep enforcing it. -->

### Windows networking: addresses, DNS and the firewall
The ideas are the same as on Linux. Only the commands change.

| Question | PowerShell |
|---|---|
| What is my address? | `Get-NetIPConfiguration` |
| Does the name resolve? | `Resolve-DnsName app.lab.test` |
| Is the port open? | `Test-NetConnection app.lab.test -Port 443` |
| Who is listening here? | `Get-NetTCPConnection -State Listen` |

The older `ipconfig /all`, `nslookup` and `ping` still work.

Windows Server can also provide these services for a network. The **DNS** role is nearly always on the domain controllers. The **DHCP** role hands out addresses. In a domain, computers must use the **domain's DNS servers**, not a public one such as 8.8.8.8, or they will never find a domain controller.

**Windows Defender Firewall** has three profiles: Domain, Private and Public. A server that thinks it is on a Public network blocks more. Do not switch the firewall off to test something. Add one rule, for one port, from one place.

<!-- simple: Same roads, different road signs. Ask for the name, then the road, then the door, in that order, exactly as you do on Linux. -->
<!-- deep: Name resolution on Windows checks the local cache and hosts file, then DNS. AD clients look up SRV records such as _ldap._tcp.dc._msdcs.<domain>. Test-NetConnection tries a real TCP connection when you give -Port, while plain ping uses ICMP, which firewalls often drop. Network Location Awareness picks the firewall profile. -->

### Hosting web apps with IIS
**IIS** (Internet Information Services) is the web server built into Windows, the way Nginx is the usual choice on Linux. You add it as a role, and it serves static files, PHP and above all **ASP.NET** apps.

Three words explain most of it:

- A **site** has a **binding**: an address, a port and a host name, so many sites can share one server
- An **application pool** is a separate worker process (`w3wp.exe`) with its own account. If one app crashes, apps in other pools carry on
- `web.config` is a file in the app's folder with its settings

A typical deployment stops the pool or puts an `app_offline.htm` file in the folder, copies the new files, and starts the pool again. Windows locks files that are in use, so copying over a running app fails. Keep the previous version in its own folder, and going back is only a change of path.

When a page shows **500.19**, `web.config` is wrong. **503** means the pool is stopped. **403.14** means no default page was found. Logs are in `C:\inetpub\logs\LogFiles`.

<!-- simple: IIS is a building with a receptionist. The name on the letter decides which office it goes to. Each office has its own staff, so a fire in one does not empty the others. -->
<!-- deep: http.sys in the kernel receives requests and queues them per pool; the WAS service starts worker processes. ASP.NET Core runs behind IIS through the ASP.NET Core Module, either in-process or as a reverse proxy to Kestrel. Give each pool its own ApplicationPoolIdentity and grant only that identity access to the folder. -->

### Managing many Windows servers as code
One server you can fix by hand. For twenty you need the same habits you use on Linux: describe what you want in a file, keep it in Git, and let a tool apply it.

- **Ansible** manages Windows from a Linux control machine over WinRM or SSH. Modules start with `ansible.windows.win_`, such as `win_feature`, `win_service` and `win_updates`
- **PowerShell DSC** (Desired State Configuration) describes the wanted state in PowerShell terms. Microsoft's newer DSC version 3 is a separate cross-platform tool
- **Terraform** creates the machines, just as it does for Linux
- **Packer** builds a patched Windows image, so new servers start ready
- **Windows containers** exist too. They need a Windows host, their images are measured in gigabytes, and Kubernetes can run them on Windows nodes

**Updates** come monthly. Release them in rings: test machines first, then a small group, then everything, with restarts in a time window that people know about. Windows Server Update Services still works, although Microsoft no longer adds features to it.

Many teams keep Windows for what truly needs it and move new services to Linux containers.

<!-- simple: You already know this story. Write down how the server should look, keep the paper in Git, and let a machine compare and fix. The words change on Windows. The idea does not. -->
<!-- deep: Ansible ships PowerShell to the target instead of Python, so ordinary modules do not work on Windows hosts; use the win_ ones. For double-hop problems with file shares, use CredSSP or a become plugin with care. Windows container base images must match the host's Windows version unless you use Hyper-V isolation. -->

### Protect Active Directory, and read what it tells you
Active Directory decides who may log in to almost everything. Whoever controls it controls the company. So protect it more than any other server, and listen to its logs.

Protect it:

- **Tiers.** Administrators of the domain only log in to domain controllers. They use a separate account and a separate machine, never the laptop they read email on. If the laptop is broken into, the most powerful password was never there.
- **Few members** in Domain Admins, reviewed every month. Service accounts almost never belong there.
- **Service accounts** with long random passwords that change by themselves: use group Managed Service Accounts.
- **Windows LAPS** gives every computer its own local administrator password, so one stolen password does not open the next machine.
- **Patch and back up** the domain controllers, and practise a restore.

Listen to it. A few **event IDs** tell most of the story:

- **4624** a login that worked, **4625** one that failed
- **4720** a user was created, **4732** someone was added to a local security group, **4728** to a global one
- **7045** a new service was installed (System log)
- **1102** the audit log was cleared. That is rarely innocent.

**Sysmon** is a free Microsoft tool that adds detail Windows does not log by default: which program started which, with its command line, and what it connected to.

<!-- simple: It is the key cabinet of the building. Few people get near it, and there is a bell on the door. -->
<!-- deep: Send the logs to another machine at once, because an intruder with administrator rights can clear the local copy. Many 4625 events for one user is password guessing; one 4625 each for many users from one address is password spraying, which account lockout does not catch. Turn on the audit policy subcategories you need by Group Policy, and start Sysmon from a published configuration, not from an empty one. -->

## Commands and examples
### Say the same thing three ways
```powershell
# from your own computer, over WinRM
Enter-PSSession -ComputerName web1

# one command, three servers, no desktop
Invoke-Command -ComputerName web1, web2, web3 -ScriptBlock { Get-Service W3SVC }

# over SSH, from Linux as well
ssh administrator@web1 powershell -Command "Get-Service W3SVC"
```
Not run here: it needs Windows servers you own.

**Predict first.** Which of the three opens a session you can keep typing in? <details><summary>Check your prediction</summary>Enter-PSSession. Invoke-Command and the SSH line run one thing and come back.</details>

**Trace it.**
1. Enter-PSSession moves your prompt to the other machine.
2. Invoke-Command sends the block to all three at the same time and collects the answers.
3. The SSH line starts PowerShell on the far side for one command.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
Invoke-___ -ComputerName web1, web2 -ScriptBlock { hostname }
```
<details><summary>Check the blanks</summary><code>Command</code></details>

### Ask by name, not by column
```powershell
Get-Process |
    Sort-Object WorkingSet64 -Descending |
    Select-Object -First 3 Name, @{ n = 'MB'; e = { [int]($_.WorkingSet64 / 1MB) -gt 0 } } |
    ForEach-Object { "$($_.Name) uses memory: $($_.MB)" } | Measure-Object | Select-Object -ExpandProperty Count
$one = Get-Process -Id $PID
$one.GetType().Name
$one | Get-Member -MemberType Property | Select-Object -First 4 -ExpandProperty Name
```
Output from a real run:
```text
3
Process
BasePriority
Container
EnableRaisingEvents
ExitCode
```

**Predict first.** What type of thing does Get-Process return, text or objects? <details><summary>Check your prediction</summary>Objects. GetType prints Process, and Get-Member lists the properties you can ask for.</details>

**Trace it.**
1. Sort-Object orders by a named property.
2. Select-Object keeps three and builds a new property called MB.
3. Measure-Object counts what came out of the pipeline.
4. Get-Member shows what else the object knows.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
Get-Process | ___-Object WorkingSet64 -Descending | ___-Object -First 3
```
<details><summary>Check the blanks</summary><code>Sort</code>, <code>Select</code></details>

### Search, then rehearse
```powershell
Get-Command -Verb Restart, Test -Module Microsoft.PowerShell.Management | Sort-Object Name | Select-Object -ExpandProperty Name
New-Item -ItemType Directory -Path ./oldlogs -Force | Out-Null
Remove-Item ./oldlogs -Recurse -WhatIf
"still there: $(Test-Path ./oldlogs)"
Remove-Item ./oldlogs -Recurse
"still there: $(Test-Path ./oldlogs)"
```
Output from a real run:
```text
Restart-Computer
Test-Connection
Test-Path
What if: Performing the operation "Remove Directory" on target "./oldlogs".
still there: True
still there: False
```

**Predict first.** After the line with -WhatIf, is the folder gone? <details><summary>Check your prediction</summary>No. The rehearsal prints a sentence that starts with What if and leaves the folder alone, so the first check says True.</details>

**Trace it.**
1. Get-Command filters by verb, so you see only the actions you asked about.
2. New-Item makes a harmless folder to practise on.
3. -WhatIf reports and does nothing.
4. The last two lines do it for real and prove it.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
Get-___ *service*            # find commands
Get-___ Restart-Service -Examples
```
<details><summary>Check the blanks</summary><code>Command</code>, <code>Help</code></details>

### Work out the real access
A small model of the rule. No Windows needed.
```python
levels = {"None": 0, "Read": 1, "Modify": 2, "Full": 3}
names = {v: k for k, v in levels.items()}
def effective(share, ntfs_from_groups):
    ntfs = max(levels[x] for x in ntfs_from_groups)     # allows from several groups add up
    return names[min(levels[share], ntfs)]              # share and NTFS: the stricter wins
print(effective("Read",   ["Modify"]))
print(effective("Full",   ["Read", "Modify"]))
print(effective("Modify", ["None"]))
```
Output from a real run:
```text
Read
Modify
None
```

**Predict first.** What does a user get with Full on the share and two groups that give Read and Modify? <details><summary>Check your prediction</summary>Modify. The groups add up to Modify, and the share allows more than that, so NTFS decides.</details>

**Trace it.**
1. Rights from several groups are combined, so max is used.
2. Share and NTFS are both checked, so min is used.
3. Deny is left out here, because it would win over everything.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
effective = ___(share, ntfs)    # the stricter one
```
<details><summary>Check the blanks</summary><code>min</code></details>

### Look at a service that failed
```powershell
Get-Service | Where-Object { $_.Status -eq 'Stopped' -and $_.StartType -eq 'Automatic' }

Get-WinEvent -FilterHashtable @{
    LogName   = 'System'
    Level     = 1, 2                       # critical and error
    StartTime = (Get-Date).AddHours(-2)
} | Sort-Object TimeCreated | Select-Object -First 5 TimeCreated, Id, ProviderName, Message
```
Not run here: Get-Service and Get-WinEvent exist only on Windows.

**Predict first.** Why sort by TimeCreated and take the first five? <details><summary>Check your prediction</summary>Because the log gives the newest first, and the cause is usually among the oldest entries in the window.</details>

**Trace it.**
1. The first command finds services that should be running and are not.
2. The hashtable lets Windows filter before sending anything back.
3. Sorting oldest first puts the likely cause at the top.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
Get-WinEvent -FilterHashtable @{ LogName='___'; Level=2; StartTime=(Get-Date).AddHours(___) }
```
<details><summary>Check the blanks</summary><code>System</code>, <code>-2</code></details>

### The same mistake, ignored and then caught
```powershell
"--- default: the error is not a stop"
Get-Item ./nope.txt -ErrorAction SilentlyContinue
"carried on"
"--- with Stop"
$ErrorActionPreference = 'Stop'
try {
    Get-Item ./nope.txt
    "you will not see this"
} catch {
    "stopped: $($_.CategoryInfo.Category)"
}
```
Output from a real run:
```text
--- default: the error is not a stop
carried on
--- with Stop
stopped: ObjectNotFound
```

**Predict first.** Does the line after the second Get-Item run? <details><summary>Check your prediction</summary>No. With Stop the error jumps straight to catch, so you see the word stopped and the reason.</details>

**Trace it.**
1. The first Get-Item fails and the script goes on as if nothing happened.
2. $ErrorActionPreference turns errors into stops.
3. try holds the risky part.
4. catch receives the error object and prints its category.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
___ { Copy-Item app.zip D:\site } ___ { Write-Error $_; exit 1 }
```
<details><summary>Check the blanks</summary><code>try</code>, <code>catch</code></details>

### Create people the repeatable way
```powershell
Import-Csv ./staff.csv | ForEach-Object {
    New-ADUser -Name $_.Name -SamAccountName $_.Login `
        -Path 'OU=Jos,OU=Staff,DC=lab,DC=test' `
        -AccountPassword (Read-Host "Password for $($_.Login)" -AsSecureString) `
        -ChangePasswordAtLogon $true -Enabled $true
    Add-ADGroupMember -Identity "GG-$($_.Team)" -Members $_.Login
}
Get-ADGroupMember 'GG-Finance' | Select-Object Name
```
Not run here: it needs a domain controller. `lab.test` is a made-up domain.

**Predict first.** Why does the script add each person to a group instead of to folders? <details><summary>Check your prediction</summary>Because the group already has the right access. Adding or removing one membership is enough when people move.</details>

**Trace it.**
1. Import-Csv turns each row into an object with Name, Login and Team.
2. New-ADUser creates the account in the right OU.
3. The password is typed, never stored in the script.
4. Add-ADGroupMember gives access through the team's group.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
Add-ADGroup___ -Identity 'GG-Finance' -Members ada
```
<details><summary>Check the blanks</summary><code>Member</code></details>

### Which policy wins?
```python
applied = [("Local", {"lock": 30}), ("Site", {}), ("Domain", {"lock": 10, "wallpaper": "logo"}), ("OU Kiosks", {"lock": 0})]
result, source = {}, {}
for level, settings in applied:              # the order Windows uses
    for name, value in settings.items():
        result[name], source[name] = value, level
for name in result: print(f"{name:<10}{result[name]!s:<6}from {source[name]}")
```
Output from a real run:
```text
lock      0     from OU Kiosks
wallpaper logo  from Domain
```

**Predict first.** Which level decides the lock setting here? <details><summary>Check your prediction</summary>OU Kiosks. It comes last, so it overwrites the domain value of 10 with 0. Nobody closer touches the wallpaper, so the domain keeps that.</details>

**Trace it.**
1. The list is in the order Windows applies policies.
2. Each level overwrites settings that are already there.
3. source remembers who wrote last, which is what gpresult tells you.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
gpresult /___     # short report
gpupdate /___     # fetch changes now
```
<details><summary>Check the blanks</summary><code>r</code>, <code>force</code></details>

### One rule, not an open door
```powershell
# allow HTTPS in, only from the load balancer's subnet
New-NetFirewallRule -DisplayName 'HTTPS from LB' -Direction Inbound `
    -Protocol TCP -LocalPort 443 -RemoteAddress 10.0.1.0/24 -Action Allow

Get-NetFirewallRule -DisplayName 'HTTPS from LB' | Get-NetFirewallPortFilter
Test-NetConnection web1.lab.test -Port 443 | Select-Object ComputerName, TcpTestSucceeded
```
Not run here: these cmdlets exist only on Windows.

**Predict first.** Can a laptop at 10.0.9.5 reach the site through this rule? <details><summary>Check your prediction</summary>No. Only addresses in 10.0.1.0/24 are allowed, so other connections stay blocked by default.</details>

**Trace it.**
1. The rule names one direction, one protocol, one port and one source.
2. The second command reads the rule back, so you check what exists and not what you meant.
3. The last command proves it from the outside.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
New-NetFirewallRule -Direction ___ -Protocol TCP -LocalPort 443 -Action ___ -DisplayName 'HTTPS'
```
<details><summary>Check the blanks</summary><code>Inbound</code>, <code>Allow</code></details>

### A site from nothing
```powershell
Install-WindowsFeature Web-Server -IncludeManagementTools
New-Item -ItemType Directory C:\sites\shop\v1 -Force
Set-Content C:\sites\shop\v1\index.html '<h1>shop v1</h1>'

New-WebAppPool -Name 'shop'
New-Website -Name 'shop' -Port 8080 -PhysicalPath 'C:\sites\shop\v1' -ApplicationPool 'shop'
Invoke-WebRequest http://localhost:8080 | Select-Object StatusCode

# next release: a new folder, then point the site at it
Set-ItemProperty 'IIS:\Sites\shop' -Name physicalPath -Value 'C:\sites\shop\v2'
```
Not run here: it needs a Windows Server.

**Predict first.** How would you go back to version 1? <details><summary>Check your prediction</summary>Point physicalPath at the v1 folder again. The old files were never touched.</details>

**Trace it.**
1. The role adds IIS and its tools.
2. A folder per version means nothing is overwritten.
3. The pool keeps this app apart from others.
4. Changing the path is the whole release.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
New-Website -Name shop -Port 8080 -PhysicalPath C:\sites\shop\v1 -Application___ shop
```
<details><summary>Check the blanks</summary><code>Pool</code></details>

### One playbook for the Windows group
```yaml
- name: Web servers on Windows
  hosts: windows_web
  tasks:
    - name: IIS is installed
      ansible.windows.win_feature:
        name: Web-Server
        state: present
        include_management_tools: true
    - name: The home page is ours
      ansible.windows.win_copy:
        src: index.html
        dest: C:\inetpub\wwwroot\index.html
    - name: The web service is running and starts with Windows
      ansible.windows.win_service:
        name: W3SVC
        state: started
        start_mode: auto
```
Not run here: it needs Windows hosts. The inventory group also needs `ansible_connection: winrm` (or `ssh`) and a login from Ansible Vault.

**Predict first.** What should the second run report if nobody touched the servers? <details><summary>Check your prediction</summary>changed=0 for every host. The tasks describe a state, and the state is already true.</details>

**Trace it.**
1. win_feature adds the role only when it is missing.
2. win_copy compares the file first and copies only a different one.
3. win_service checks two things: running now, and starting with Windows.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
ansible.windows.win____:
  name: W3SVC
  state: ___
```
<details><summary>Check the blanks</summary><code>service</code>, <code>started</code></details>

### Guessing or spraying? Read the failed logins
```python
from collections import defaultdict
events = [("4625", "ada", "10.0.0.5")] * 12 + \
         [("4625", u, "10.0.0.9") for u in ("ada", "musa", "zoe", "ibrahim", "chioma", "sam")] + \
         [("4624", "zoe", "10.0.0.9"), ("4625", "sam", "10.0.0.7"), ("4624", "sam", "10.0.0.7")]
users, fails, wins = defaultdict(set), defaultdict(int), defaultdict(set)
for eid, user, ip in events:
    if eid == "4625": users[ip].add(user); fails[ip] += 1
    if eid == "4624": wins[ip].add(user)
for ip in fails:
    if len(users[ip]) >= 5: kind = "spraying: many users, one address"
    elif fails[ip] >= 10:   kind = "guessing: one user, many tries"
    else:                   kind = "a typo, probably"
    print(ip, "|", kind, "|", "THEN LOGGED IN AS " + ", ".join(wins[ip]) if wins[ip] and "typo" not in kind else "no worrying login")
```
Output from a real run:
```text
10.0.0.5 | guessing: one user, many tries | no worrying login
10.0.0.9 | spraying: many users, one address | THEN LOGGED IN AS zoe
10.0.0.7 | a typo, probably | no worrying login
```

**Predict first.** One address failed only once for each user. Is it the harmless one? <details><summary>Check your prediction</summary>No. It tried six different people and then got in as one of them.</details>

**Trace it.**
1. Group the failures by the address they came from.
2. Many users from one address is the shape of spraying.
3. Many tries at one user is guessing.
4. A success right after the failures is the line you act on first.

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
if eid == "___": users[ip].add(user); fails[ip] += 1
```
<details><summary>Check the blanks</summary><code>4625</code></details>

## Try it
Labs 1 and 2 work on any system with PowerShell 7. Labs 3 and 4 need a Windows Server VM. Use an evaluation copy, keep it off the internet, and delete it when you finish.

### Lab 1: Answer questions with the pipeline
1. Install PowerShell 7 and start it with `pwsh`.
2. Find the five processes using the most memory.
3. Save them to a CSV file with the name and memory in MB.
4. Read the file back and show only the ones above 100 MB.

**Check:** you never typed a column number, only property names.

### Lab 2: A disk report that fails properly
1. Write `Get-DiskReport.ps1` with a `-MinimumFreePercent` parameter and a default of 15.
2. Use `Get-PSDrive -PSProvider FileSystem`. Return one object per drive.
3. Exit with code 1 if any drive is below the limit.

**Check:** `pwsh ./Get-DiskReport.ps1; echo $LASTEXITCODE` gives 0 with a low limit and 1 with a limit of 100.

### Lab 3: A small domain
1. On a Windows Server VM, add the role: `Install-WindowsFeature AD-Domain-Services -IncludeManagementTools`.
2. Create a forest called `lab.test` with `Install-ADDSForest`.
3. Create an OU, a security group and two users with PowerShell.
4. Share a folder, give the group read access, and test with one user inside the group and one outside.

**Check:** adding the second user to the group and signing in again is the only thing needed to let them in.

### Lab 4: IIS from Ansible
1. Turn on SSH or WinRM on the VM.
2. From Linux, use the `ansible.windows` collection to install IIS and copy one page.
3. Run the playbook a second time.

**Check:** the page opens in your browser, and the second run reports `changed=0`.

## Common mistakes
- **Treating PowerShell output as text.** Use the property, not a column position.
- **Giving rights to people instead of groups.** It works today and nobody can explain it next year.
- **Editing the Default Domain Policy for everything.** Make a new policy per purpose, linked to the right OU.
- **Working as Domain Admin all day.** Use a normal account, and a separate admin account when you need it.
- **Turning off the firewall "to test".** It stays off. Open one port with one rule.
- **Setting `-ExecutionPolicy Bypass` everywhere.** Sign scripts, or use RemoteSigned.

## Security notes
- Protect domain controllers first. Whoever controls one controls every machine in the domain.
- Never sign in to an ordinary PC with a Domain Admin account. Its credentials can be left behind there.
- Use group managed service accounts for services, so nobody has to know or rotate the password by hand.
- Use LAPS so every machine has its own local administrator password.
- Turn on PowerShell script block logging and send event logs to a central place.
- Remote Desktop should never face the internet. Put it behind a VPN or a gateway with a second factor.
- Install updates in rings: a few test machines first, then the rest, on a schedule people know.

## Interview questions
**Q:** What makes the PowerShell pipeline different from Bash?
**A:** It passes objects, not text. Each object has named properties, so I filter with `Where-Object CPU -gt 100` instead of cutting out a column and hoping the layout never changes.

**Q:** What does Active Directory do?
**A:** It is the directory of users, groups and computers for a Windows domain, and domain controllers use it to check who somebody is. Tickets are handled by Kerberos, and machines find a controller through DNS.

**Q:** A user cannot open a share although the folder permissions look right. What do you check?
**A:** Group membership first, and whether they have signed in again since it changed. Then the share permissions as well as the NTFS ones, because the stricter of the two wins, and then any Deny entry.

**Q:** In what order are Group Policies applied?
**A:** Local, site, domain, then OU, from the outermost OU to the innermost. The last one written wins, unless one is enforced or inheritance is blocked. `gpresult /r` shows the result.

**Q:** How would you manage twenty Windows servers from a Linux pipeline?
**A:** With Ansible over WinRM or SSH and the Windows modules, or with PowerShell remoting. The playbooks live in Git, and I run them against one server before the rest.

**Q:** A Windows service will not start. Where do you look?
**A:** `Get-Service` for its state, then the System and Application event logs around that time. Common causes are a wrong service account password, a missing file, or a port already in use.

## Quiz
### What travels through the PowerShell pipeline?
- [ ] Lines of text
- [x] Objects with named properties
- [ ] Files on disk
- [ ] Compressed data
> Commands pass whole objects, so the next command can use any property by name.

### Which command shows the properties an object has?
- [ ] Get-Help
- [ ] Get-Command
- [x] Get-Member
- [ ] Get-Content
> Pipe an object to Get-Member to see its type, properties and methods.

### Which cmdlet name follows the PowerShell naming rule?
- [x] Restart-Service
- [ ] ServiceRestart
- [ ] RestartServices
- [ ] service_restart
> Names are Verb-Noun, with an approved verb and a singular noun.

### Share permission is Read, NTFS permission is Modify. What can the user do over the network?
- [x] Read only
- [ ] Modify
- [ ] Nothing at all
- [ ] Full control
> Over the network both are checked, and the stricter one decides.

### What is an organisational unit mainly for?
- [ ] Giving people access to files
- [x] Grouping users and computers so policy and admin rights can be applied to them
- [ ] Storing backups
- [ ] Separating two companies
> OUs are for policy and delegation. Access to resources is given with security groups.

### Which policy level is applied last, and normally wins?
- [ ] Local
- [ ] Site
- [ ] Domain
- [x] The OU closest to the object
> The order is local, site, domain, OU. Later settings overwrite earlier ones.

### How does a computer find a domain controller?
- [ ] It scans every IP address
- [x] It asks DNS for the domain's service records
- [ ] It reads the hosts file
- [ ] It asks DHCP for a list of users
> Active Directory registers SRV records in DNS. If DNS is wrong, logins fail.

### Where do you look first when a Windows service refuses to start?
- [x] The System and Application event logs
- [ ] The recycle bin
- [ ] The browser history
- [ ] The Group Policy editor
> The service manager writes the reason to the event log.

### Recall (Shell Scripting): what should a script return when a check fails?
- [ ] Nothing
- [x] An exit code that is not zero
- [ ] The word failed, with exit code 0
- [ ] A new file
> Pipelines read the exit code. In PowerShell use `exit 1` in a script.

### Recall (Networking Essentials): which port does Remote Desktop use by default?
- [ ] 22
- [ ] 443
- [x] 3389
- [ ] 5985
> 3389 is RDP. 22 is SSH, and 5985 is WinRM over HTTP.

### Recall (Linux): what is the closest Linux idea to running a tool with `Run as administrator`?
- [ ] chmod
- [x] sudo
- [ ] cron
- [ ] grep
> Both raise your rights for one task instead of staying powerful all day.

### One address fails once for each of forty users. What does that look like?
- [ ] One person's typo
- [ ] A broken clock
- [x] Password spraying
- [ ] A normal Monday
> Trying one common password on many users stays under the lockout limit.

## Cheat sheet
| Job | PowerShell | Linux idea |
|---|---|---|
| Find a command | `Get-Command *service*` | `apropos` |
| Read the manual | `Get-Help Get-Service -Examples` | `man` |
| See properties | `Get-Process \| Get-Member` | |
| Filter | `Where-Object CPU -gt 100` | `awk`, `grep` |
| Services | `Get-Service`, `Restart-Service` | `systemctl` |
| Logs | `Get-WinEvent -LogName System -MaxEvents 20` | `journalctl` |
| Test a port | `Test-NetConnection host -Port 443` | `nc -zv` |
| Permissions | `Get-Acl`, `icacls` | `ls -l`, `getfacl` |
| Policy in force | `gpresult /r` | |
| Remote command | `Invoke-Command -ComputerName web1 { hostname }` | `ssh web1 hostname` |

## Go deeper
- [Ansible](#ansible): the same playbook ideas, now for Windows hosts too
- [Azure, GCP and Serverless](#cloud-other): where most rented Windows servers live
- [Security Foundations](#security-foundations): least privilege, logging and hardening
- Microsoft Learn has free Windows Server and PowerShell paths, and evaluation copies for labs
