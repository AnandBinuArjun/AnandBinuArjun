# Repository maintenance notes

- Generated profile assets are public. Review `profile/Anand-CV.pdf` before each public release and remove personal contact details or information that should not be indexed.
- The repository currently has no license file. Public visibility does not grant reuse rights. Add a license only after the repository owner chooses the intended terms.
- Workflow publishers that write to `main` share the `profile-main-publisher` concurrency group and do not cancel an in-progress publisher.
- Python animation dependencies are pinned in `requirements/` and installed from those files.
