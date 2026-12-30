
# Proxy to the cli of the DbDiagram app (pwa/cli/dbdiagram.ts of https://github.com/stopsopa/databases):
# passes every argument to it, untouched, and ends with its exit code.
#
# Why: the cli is called "node /long/path/to/pwa/cli/dbdiagram.ts ...". This file is meant to be copied alone
# to ~/.dbdiagram/dbdiagram.sh, with ~/.dbdiagram in PATH, so the app can be opened on a project from any
# directory with just "dbdiagram.sh". How to download it and register the PATH: "CLI" in README.md.
#
# The cli is taken from a clone of the repository:
#   ~/Workspace/STOPSOPA__databases/STOPSOPA__databases/pwa/cli/dbdiagram.ts
# a clone (or the downloaded dbdiagram.ts alone) somewhere else: give its path in the env var DBDIAGRAM_CLI.
#
# NODE_OPTIONS is emptied for the call: a shell attaching a debugger through it would break a one-off run.
#
# Usage (from anywhere, every option: --help, examples: pwa/EXAMPLES.md):
#   dbdiagram.sh                               # opens the project of the current directory
#   dbdiagram.sh --dir ~/shop --name "Shop"    # opens the project of ~/shop
#   dbdiagram.sh --print                       # only prints the link web+dbdiagram://open?...
#   dbdiagram.sh --help                        # every option of the cli
#   DBDIAGRAM_CLI=~/tools/dbdiagram.ts dbdiagram.sh --help    # the cli from another place
#   /bin/bash ~/.dbdiagram/dbdiagram.sh --help                # without PATH and without chmod +x
#
# Exit code: the one of the cli, 1 when the cli is not found

_CLI="${DBDIAGRAM_CLI:-${HOME}/Workspace/STOPSOPA__databases/STOPSOPA__databases/pwa/cli/dbdiagram.ts}"

# single brackets on purpose: started by its name from PATH this file has no shebang, so a shell may run it
# with /bin/sh, which doesn't have to know [[ ]]
if [ -f "${_CLI}" ]; then
  NODE_OPTIONS="" node "${_CLI}" "${@}"
else
  echo "${0} error: the cli of DbDiagram not found, DBDIAGRAM_CLI=>${DBDIAGRAM_CLI}< looked for file >${_CLI}<"
  exit 1
fi
