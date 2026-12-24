/* Site settings. Everything works with the defaults; set `endpoint` to collect votes and error reports centrally. */
window.DSH_CONFIG = {
  repo: 'thesavvybyjude/devops-study-hub',
  // Optional collector (see docs/FEEDBACK_SETUP.md). Leave '' to keep feedback in the visitor's browser
  // and send it only through the prefilled GitHub issue buttons.
  endpoint: '',
  // Visit counter (see docs/VISIT_COUNTER.md). Put your GoatCounter site code here to switch it on. '' keeps it off.
  counter: '',
  // Hosts where error reports are sent. Local previews and the Claude artifact viewer are never reported.
  reportHosts: ['thesavvybyjude.github.io']
};
